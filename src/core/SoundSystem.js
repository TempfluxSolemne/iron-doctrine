/**
 * SoundSystem.js — IRON DOCTRINE
 * 
 * Sistema de audio modular y ligero utilizando la API de Web Audio.
 * Sintetiza sonidos tácticos y música ambiental procedimental para evitar la
 * descarga de archivos de audio pesados y asegurar compatibilidad directa 
 * con el protocolo file:// sin problemas de CORS.
 */

class SoundSystem {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;

        // Estado inicial
        this.musicMuted = false;
        this.sfxMuted = false;
        this.musicVolumeVal = 0.25; // 0.0 a 1.0
        this.sfxVolumeVal = 0.40;   // 0.0 a 1.0

        this.musicOscillators = [];
        this.isMusicPlaying = false;
        
        // Cargar preferencias guardadas en localStorage si existen
        this._loadSettings();
    }

    /**
     * Inicializa el contexto de audio. Debe ser invocado ante la primera interacción del usuario.
     */
    init() {
        if (this.ctx) return;

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            console.warn("La API de Web Audio no está soportada en este navegador.");
            return;
        }

        try {
            this.ctx = new AudioContextClass();
            
            // Creación de Nodos de Ganancia
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
            this.masterGain.connect(this.ctx.destination);

            this.musicGain = this.ctx.createGain();
            this.musicGain.gain.setValueAtTime(this.musicMuted ? 0 : this.musicVolumeVal, this.ctx.currentTime);
            this.musicGain.connect(this.masterGain);

            this.sfxGain = this.ctx.createGain();
            this.sfxGain.gain.setValueAtTime(this.sfxMuted ? 0 : this.sfxVolumeVal, this.ctx.currentTime);
            this.sfxGain.connect(this.masterGain);

            // Iniciar música ambiental
            this.playAmbientMusic();

            // Vincular automáticamente los sonidos de botones en el DOM
            this.attachDynamicButtonSounds();

            console.log("MIMIR SoundSystem: Inicializado correctamente.");
        } catch (e) {
            console.error("Error al inicializar el SoundSystem:", e);
        }
    }

    /**
     * Carga las preferencias del usuario desde localStorage.
     */
    _loadSettings() {
        const musicMute = localStorage.getItem('id_music_muted');
        if (musicMute !== null) this.musicMuted = musicMute === 'true';

        const sfxMute = localStorage.getItem('id_sfx_muted');
        if (sfxMute !== null) this.sfxMuted = sfxMute === 'true';

        const musicVol = localStorage.getItem('id_music_volume');
        if (musicVol !== null) this.musicVolumeVal = parseFloat(musicVol);

        const sfxVol = localStorage.getItem('id_sfx_volume');
        if (sfxVol !== null) this.sfxVolumeVal = parseFloat(sfxVol);
    }

    /**
     * Guarda las preferencias de audio en localStorage.
     */
    _saveSettings() {
        localStorage.setItem('id_music_muted', this.musicMuted);
        localStorage.setItem('id_sfx_muted', this.sfxMuted);
        localStorage.setItem('id_music_volume', this.musicVolumeVal);
        localStorage.setItem('id_sfx_volume', this.sfxVolumeVal);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // MÚSICA AMBIENTAL (SÍNTESIS CONTINUA)
    // ══════════════════════════════════════════════════════════════════════════

    playAmbientMusic() {
        if (!this.ctx || this.isMusicPlaying) return;
        this.isMusicPlaying = true;

        // Crear una base de drone oscuro y misterioso utilizando múltiples ondas senoidales/triangulares
        // que simulan un sintetizador analógico de baja frecuencia
        const baseFrequencies = [55.0, 82.41, 110.0, 164.81]; // La1, Mi2, La2, Mi3

        baseFrequencies.forEach((freq, index) => {
            const osc = this.ctx.createOscillator();
            const gainNode = this.ctx.createGain();

            // Usamos triangle para un sonido cálido y analógico, y sine para las fundamentales
            osc.type = index % 2 === 0 ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

            // Filtro pasa-bajos individual para suavizar armónicos
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(250, this.ctx.currentTime);

            // Volumen base bajo para que sea música estratégica no invasiva
            const targetGain = 0.04 - (index * 0.008); 
            gainNode.gain.setValueAtTime(targetGain, this.ctx.currentTime);

            // Oscilador de baja frecuencia (LFO) para modular la amplitud muy lentamente (generar oleadas)
            const lfo = this.ctx.createOscillator();
            const lfoGain = this.ctx.createGain();
            
            // Frecuencia del LFO extremadamente lenta (ej. de 12 a 25 segundos por ciclo)
            lfo.frequency.setValueAtTime(0.04 + (index * 0.015), this.ctx.currentTime);
            lfoGain.gain.setValueAtTime(targetGain * 0.45, this.ctx.currentTime);

            lfo.connect(lfoGain);
            lfoGain.connect(gainNode.gain);

            osc.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(this.musicGain);

            osc.start(this.ctx.currentTime);
            lfo.start(this.ctx.currentTime);

            this.musicOscillators.push({ osc, lfo, gainNode, lfoGain });
        });
    }

    stopAmbientMusic() {
        this.musicOscillators.forEach(item => {
            try {
                item.osc.stop();
                item.lfo.stop();
            } catch (e) {}
        });
        this.musicOscillators = [];
        this.isMusicPlaying = false;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // EFECTOS DE SONIDO (SÍNTESIS DE CORTA DURACIÓN)
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Sonido corto al pasar el puntero sobre botones interactivos.
     */
    playSFXHover() {
        if (!this.ctx || this.sfxMuted) return;
        if (this.ctx.state === 'suspended') return;

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, this.ctx.currentTime);
        // Caída rápida de frecuencia para que sea un "clic" sutil
        osc.frequency.exponentialRampToValueAtTime(700, this.ctx.currentTime + 0.025);

        gainNode.gain.setValueAtTime(0.015, this.ctx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.025);

        osc.connect(gainNode);
        gainNode.connect(this.sfxGain);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.03);
    }

    /**
     * Sonido digital al hacer clic en un botón.
     */
    playSFXClick() {
        if (!this.ctx || this.sfxMuted) return;
        if (this.ctx.state === 'suspended') return;

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, this.ctx.currentTime); // La5
        osc.frequency.setValueAtTime(1100, this.ctx.currentTime + 0.02);
        osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.08);

        gainNode.gain.setValueAtTime(0.06, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.08);

        osc.connect(gainNode);
        gainNode.connect(this.sfxGain);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.09);
    }

    /**
     * Pitido digital complejo transmitido al finalizar el turno.
     */
    playSFXTurnEnd() {
        if (!this.ctx || this.sfxMuted) return;
        if (this.ctx.state === 'suspended') return;

        const time = this.ctx.currentTime;
        const playBeep = (freq, startOffset, duration, vol = 0.08) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, time + startOffset);
            gain.gain.setValueAtTime(vol, time + startOffset);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + startOffset + duration);

            osc.connect(gain);
            gain.connect(this.sfxGain);

            osc.start(time + startOffset);
            osc.stop(time + startOffset + duration + 0.02);
        };

        // Secuencia militar telemétrica de tres tonos rápidos y un cuarto de confirmación
        playBeep(660, 0.0, 0.07);
        playBeep(880, 0.08, 0.07);
        playBeep(1100, 0.16, 0.07);
        playBeep(550, 0.26, 0.18, 0.12);
    }

    /**
     * Crea un buffer temporal de ruido aleatorio.
     */
    _createNoiseBuffer() {
        const bufferSize = this.ctx.sampleRate * 1.5; // 1.5 segundos
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2.0 - 1.0;
        }
        return buffer;
    }

    /**
     * Mapeo de sonido de movilización de tropas (marcha/vehículos acorazados).
     */
    playSFXMobilization() {
        if (!this.ctx || this.sfxMuted) return;
        if (this.ctx.state === 'suspended') return;

        const noiseBuffer = this._createNoiseBuffer();
        const noiseSource = this.ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(130, this.ctx.currentTime);
        filter.Q.setValueAtTime(2.5, this.ctx.currentTime);

        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.0, this.ctx.currentTime);
        
        // Ritmo rítmico pesado simulando marcha de infantería / vehículos
        gainNode.gain.linearRampToValueAtTime(0.20, this.ctx.currentTime + 0.12);
        gainNode.gain.linearRampToValueAtTime(0.03, this.ctx.currentTime + 0.30);
        gainNode.gain.linearRampToValueAtTime(0.18, this.ctx.currentTime + 0.45);
        gainNode.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.70);

        noiseSource.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.sfxGain);

        noiseSource.start();
        noiseSource.stop(this.ctx.currentTime + 0.75);
    }

    /**
     * Efecto complejo de combate (disparos y explosiones procedimentales).
     */
    playSFXCombat() {
        if (!this.ctx || this.sfxMuted) return;
        if (this.ctx.state === 'suspended') return;

        const time = this.ctx.currentTime;
        const noiseBuffer = this._createNoiseBuffer();

        // Sub-síntesis de explosión
        const runExplosion = (delay, duration, pitch) => {
            const source = this.ctx.createBufferSource();
            source.buffer = noiseBuffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(pitch, time + delay);
            filter.frequency.exponentialRampToValueAtTime(10, time + delay + duration);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.25, time + delay);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + delay + duration);

            source.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);

            source.start(time + delay);
            source.stop(time + delay + duration + 0.05);
        };

        // Sub-síntesis de ráfaga de metralla
        const runShot = (delay, duration) => {
            const source = this.ctx.createBufferSource();
            source.buffer = noiseBuffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(900, time + delay);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.09, time + delay);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + delay + duration);

            source.connect(filter);
            filter.connect(gain);
            gain.connect(this.sfxGain);

            source.start(time + delay);
            source.stop(time + delay + duration + 0.02);
        };

        // Escenografía acústica de combate
        runExplosion(0.0, 0.45, 140); // Cañonazo inicial
        runShot(0.18, 0.05);
        runShot(0.26, 0.05);
        runShot(0.34, 0.06);
        runExplosion(0.42, 0.65, 90);  // Impacto final devastador
        runShot(0.52, 0.05);
    }

    /**
     * Acorde triunfal estilo himno militar (conquista de territorio).
     */
    playSFXConquest() {
        if (!this.ctx || this.sfxMuted) return;
        if (this.ctx.state === 'suspended') return;

        const time = this.ctx.currentTime;
        // Acorde Mayor de confirmación (Do mayor en diferentes octavas)
        const notes = [
            { f: 261.63, d: 0.0, type: 'sawtooth' }, // Do4 (Bronce base)
            { f: 329.63, d: 0.1, type: 'sawtooth' }, // Mi4
            { f: 392.00, d: 0.2, type: 'triangle' }, // Sol4 (Claridad)
            { f: 523.25, d: 0.3, type: 'sine' }      // Do5 (Brillo)
        ];

        notes.forEach(note => {
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const gainNode = this.ctx.createGain();

            osc.type = note.type;
            osc.frequency.setValueAtTime(note.f, time + note.d);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(900, time + note.d);
            filter.frequency.exponentialRampToValueAtTime(200, time + note.d + 0.55);

            gainNode.gain.setValueAtTime(0.0, time + note.d);
            gainNode.gain.linearRampToValueAtTime(0.05, time + note.d + 0.04);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, time + note.d + 0.55);

            osc.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(this.sfxGain);

            osc.start(time + note.d);
            osc.stop(time + note.d + 0.60);
        });
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CONTROL DE PARÁMETROS Y CONFIGURACIÓN
    // ══════════════════════════════════════════════════════════════════════════

    setMusicVolume(vol) {
        this.musicVolumeVal = Math.max(0.0, Math.min(1.0, vol));
        this._saveSettings();
        if (this.musicGain && !this.musicMuted) {
            this.musicGain.gain.setValueAtTime(this.musicVolumeVal, this.ctx ? this.ctx.currentTime : 0);
        }
    }

    setSFXVolume(vol) {
        this.sfxVolumeVal = Math.max(0.0, Math.min(1.0, vol));
        this._saveSettings();
        if (this.sfxGain && !this.sfxMuted) {
            this.sfxGain.gain.setValueAtTime(this.sfxVolumeVal, this.ctx ? this.ctx.currentTime : 0);
        }
    }

    toggleMusicMute() {
        this.musicMuted = !this.musicMuted;
        this._saveSettings();
        if (this.musicGain) {
            const targetGain = this.musicMuted ? 0.0 : this.musicVolumeVal;
            this.musicGain.gain.setValueAtTime(targetGain, this.ctx.currentTime);
        }
        return this.musicMuted;
    }

    toggleSFXMute() {
        this.sfxMuted = !this.sfxMuted;
        this._saveSettings();
        if (this.sfxGain) {
            const targetGain = this.sfxMuted ? 0.0 : this.sfxVolumeVal;
            this.sfxGain.gain.setValueAtTime(targetGain, this.ctx.currentTime);
        }
        return this.sfxMuted;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // VINCULACIÓN AUTOMÁTICA DE EVENTOS (DOM)
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Busca y asocia sonidos a los botones existentes o futuros en el DOM
     */
    attachDynamicButtonSounds() {
        const attachToElements = () => {
            const targets = document.querySelectorAll('button, .space-card, .nation-card, .era-tab');
            targets.forEach(el => {
                if (el.dataset.soundBound) return;
                el.dataset.soundBound = "true";

                el.addEventListener('mouseenter', () => this.playSFXHover());
                el.addEventListener('click', () => this.playSFXClick());
            });
        };

        attachToElements();

        // Vigilar cambios en el árbol del DOM para nuevos botones dinámicos
        const observer = new MutationObserver(() => attachToElements());
        observer.observe(document.body, { childList: true, subtree: true });
    }
}

// Declaración global para acceso en el juego
const gSoundSystem = new SoundSystem();

// Activación del sistema de audio ante el primer clic del usuario (Autoplay bypass)
window.addEventListener('click', () => {
    gSoundSystem.init();
}, { once: true });
