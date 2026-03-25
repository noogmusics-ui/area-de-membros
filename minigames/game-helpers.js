/* === MINI-GAMES HELPER FUNCTIONS === */

// Text-to-Speech com voz feminina
function speak(text) {
    if ('speechSynthesis' in window) {
        // Cancelar qualquer fala anterior
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'pt-BR';
        utterance.rate = 0.9; // Velocidade um pouco mais lenta para crianças
        utterance.pitch = 1.2; // Tom mais agudo (feminino)
        
        // Tentar encontrar voz feminina brasileira
        const voices = window.speechSynthesis.getVoices();
        const femaleVoice = voices.find(v => 
            v.lang.includes('pt') && v.name.toLowerCase().includes('fem')
        ) || voices.find(v => v.lang.includes('pt'));
        
        if (femaleVoice) {
            utterance.voice = femaleVoice;
        }
        
        window.speechSynthesis.speak(utterance);
        return utterance;
    }
}

// Criar botão de áudio
function createAudioButton(text) {
    const btn = document.createElement('button');
    btn.className = 'audio-btn';
    btn.innerHTML = '🔊';
    btn.title = 'Ouvir';
    btn.onclick = function() {
        this.classList.add('speaking');
        const utterance = speak(text);
        if (utterance) {
            utterance.onend = () => {
                btn.classList.remove('speaking');
            };
        } else {
            setTimeout(() => btn.classList.remove('speaking'), 1000);
        }
    };
    return btn;
}

// Criar confete colorido (fogos de artifício)
function createConfetti() {
    const container = document.createElement('div');
    container.className = 'confetti-container';
    document.body.appendChild(container);

    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B739', '#52C785'];
    const confettiCount = 50;

    for (let i = 0; i < confettiCount; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.top = -20 + 'px';
        confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.animationDelay = Math.random() * 0.3 + 's';
        confetti.style.animationDuration = (Math.random() * 1 + 2) + 's';
        confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
        container.appendChild(confetti);
    }

    // Remover depois da animação
    setTimeout(() => {
        container.remove();
    }, 3500);
}

// Flash de sucesso
function createSuccessFlash() {
    const flash = document.createElement('div');
    flash.className = 'success-flash';
    document.body.appendChild(flash);
    
    setTimeout(() => {
        flash.remove();
    }, 500);
}

// Função completa de sucesso (confete + flash + som opcional)
function celebrateSuccess(playSound = true) {
    createConfetti();
    createSuccessFlash();
    if (playSound) {
        speak('Muito bem!');
    }
}

// Carregar vozes quando disponíveis
if ('speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = function() {
        window.speechSynthesis.getVoices();
    };
}
