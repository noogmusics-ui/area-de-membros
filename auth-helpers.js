/**
 * FONETIX Authentication Helpers
 * Shared utilities for secure client-side authentication
 */

// Default admin credentials (hashed)
// Username: admin
// Password: 1234
// SHA-256 Hash of "1234": 03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4
const DEFAULT_PASSWORD_HASH = '03ac674216f3e15c761ee1a5e255f067953623c8b388b4459e13f978d7c846f4';
const DEFAULT_USERNAME = 'admin';

/**
 * Hash a password using SHA-256
 * @param {string} password - Plain text password
 * @returns {Promise<string>} - Hex encoded hash
 */
async function hashPassword(password) {
    const msgBuffer = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    return hashHex;
}

/**
 * Check rate limiting for login attempts
 * @returns {Object} - { allowed: boolean, remainingTime: number }
 */
function checkRateLimit() {
    const MAX_ATTEMPTS = 5;
    const LOCKOUT_DURATION = 15 * 60 * 1000; // 15 minutes in milliseconds
    
    const attemptsData = JSON.parse(localStorage.getItem('login_attempts') || '{"count": 0, "timestamps": []}');
    const now = Date.now();
    
    // Remove timestamps older than lockout duration
    attemptsData.timestamps = attemptsData.timestamps.filter(timestamp => 
        (now - timestamp) < LOCKOUT_DURATION
    );
    
    attemptsData.count = attemptsData.timestamps.length;
    
    if (attemptsData.count >= MAX_ATTEMPTS) {
        const oldestAttempt = Math.min(...attemptsData.timestamps);
        const remainingTime = LOCKOUT_DURATION - (now - oldestAttempt);
        
        if (remainingTime > 0) {
            return {
                allowed: false,
                remainingTime: Math.ceil(remainingTime / 1000 / 60), // minutes
                message: `Muitas tentativas. Tente novamente em ${Math.ceil(remainingTime / 1000 / 60)} minutos.`
            };
        }
    }
    
    return { allowed: true, remainingTime: 0 };
}

/**
 * Record a failed login attempt
 */
function recordFailedAttempt() {
    const attemptsData = JSON.parse(localStorage.getItem('login_attempts') || '{"count": 0, "timestamps": []}');
    attemptsData.timestamps.push(Date.now());
    attemptsData.count = attemptsData.timestamps.length;
    localStorage.setItem('login_attempts', JSON.stringify(attemptsData));
}

/**
 * Clear login attempts (on successful login)
 */
function clearLoginAttempts() {
    localStorage.removeItem('login_attempts');
}

/**
 * Create a secure session token
 * @returns {string} - Random session token
 */
function createSessionToken() {
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Set authenticated session
 * @param {string} username - Username
 */
function setAuthSession(username) {
    const sessionData = {
        token: createSessionToken(),
        username: username,
        loginTime: Date.now(),
        expiresAt: Date.now() + (30 * 24 * 60 * 60 * 1000) // 30 days
    };
    
    localStorage.setItem('auth_session', JSON.stringify(sessionData));
    localStorage.setItem('auth', 'true'); // Keep for backward compatibility
    localStorage.setItem('userEmail', `${username}@fonetix.com`);
    
    clearLoginAttempts();
}

/**
 * Verify if session is valid
 * @returns {boolean} - True if session is valid
 */
function verifySession() {
    const sessionData = JSON.parse(localStorage.getItem('auth_session') || 'null');
    
    if (!sessionData) {
        return false;
    }
    
    // Check if session expired
    if (Date.now() > sessionData.expiresAt) {
        clearAuthSession();
        return false;
    }
    
    return true;
}

/**
 * Clear authentication session
 */
function clearAuthSession() {
    localStorage.removeItem('auth_session');
    localStorage.removeItem('auth');
    localStorage.removeItem('userEmail');
}

/**
 * Get stored password hash
 * @returns {string} - Password hash
 */
function getStoredPasswordHash() {
    return DEFAULT_PASSWORD_HASH;
}

/**
 * Update stored password hash
 * @param {string} newPasswordHash - New password hash
 */
function updatePasswordHash(newPasswordHash) {
    localStorage.setItem('password_hash', newPasswordHash);
}

/**
 * Verify login credentials
 * @param {string} username - Username (will be trimmed and lowercased)
 * @param {string} password - Password (will be trimmed)
 * @returns {Promise<Object>} - { success: boolean, message: string }
 */
async function verifyCredentials(username, password) {
    // Check rate limiting first
    const rateLimit = checkRateLimit();
    if (!rateLimit.allowed) {
        return {
            success: false,
            message: rateLimit.message
        };
    }
    
    // Normalize inputs
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedPassword = password.trim();
    
    // Hash the password
    const hashedPassword = await hashPassword(normalizedPassword);
    const storedHash = getStoredPasswordHash();
    
    // Verify credentials
    if (normalizedUsername === DEFAULT_USERNAME && hashedPassword === storedHash) {
        setAuthSession(normalizedUsername);
        return {
            success: true,
            message: 'Login bem-sucedido!'
        };
    } else {
        recordFailedAttempt();
        return {
            success: false,
            message: 'Usuário ou senha incorretos.'
        };
    }
}

/**
 * Change password
 * @param {string} currentPassword - Current password
 * @param {string} newPassword - New password (min 4 chars)
 * @returns {Promise<Object>} - { success: boolean, message: string }
 */
async function changePassword(currentPassword, newPassword) {
    // Validate new password
    if (newPassword.trim().length < 4) {
        return {
            success: false,
            message: 'A senha deve ter no mínimo 4 caracteres.'
        };
    }
    
    // Verify current password
    const currentHash = await hashPassword(currentPassword.trim());
    const storedHash = getStoredPasswordHash();
    
    if (currentHash !== storedHash) {
        return {
            success: false,
            message: 'Senha atual incorreta.'
        };
    }
    
    // Update password
    const newHash = await hashPassword(newPassword.trim());
    updatePasswordHash(newHash);
    
    return {
        success: true,
        message: 'Senha alterada com sucesso!'
    };
}
