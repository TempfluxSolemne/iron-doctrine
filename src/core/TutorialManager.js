/**
 * TutorialManager.js — IRON DOCTRINE
 * 
 * Gestiona el tutorial interactivo paso a paso.
 * El tutorial es completamente omitible y no bloquea la jugabilidad.
 * Cada paso actualiza el contenido del overlay de tutorial en el DOM.
 */
class TutorialManager {
    /**
     * @param {Function} onComplete - Callback llamado cuando el tutorial termina u omite
     */
    constructor(onComplete) {
        this.onComplete = onComplete || (() => {});
        this.currentStep = 0;

        /**
         * Pasos del tutorial con icono, título y descripción instructiva.
         * Cada paso enseña un concepto fundamental del juego.
         */
        this.steps = [
            {
                icon:  '🌍',
                title: 'El Mapa Mundial',
                body:  'El mapa representa el mundo dividido en provincias. Cada territorio pertenece a una nación o permanece neutral (gris oscuro). Haz clic en cualquier provincia para inspeccionarla.'
            },
            {
                icon:  '💰',
                title: 'Economía Nacional',
                body:  'Cada turno, tu tesoro crece con los ingresos de tus territorios. Más territorios = más oro. Usa el oro para reclutar tropas (10 ¤ por unidad) y financiar la diplomacia.'
            },
            {
                icon:  '⚔',
                title: 'Sistema de Guerra',
                body:  'Selecciona un territorio propio y haz clic en "Ofensiva". Luego haz clic en un territorio vecino enemigo. El combate es probabilístico: más tropas = más probabilidades de éxito, pero hay variaciones aleatorias.'
            },
            {
                icon:  '→',
                title: 'Movilización de Tropas',
                body:  'Selecciona un territorio propio y haz clic en "Mover Tropas". Luego selecciona un territorio aliado adyacente para transferir tropas. Esto fortalece tus fronteras antes de una ofensiva.'
            },
            {
                icon:  '🤝',
                title: 'Diplomacia',
                body:  'Al seleccionar un territorio ajeno verás el panel diplomático. Puedes enviar regalos (+relación), lanzar insultos (−relación) o proponer alianzas cuando la relación supera 60 puntos.'
            },
            {
                icon:  '🎯',
                title: '¡Listo para la Doctrina!',
                body:  'Finaliza tu turno con el botón dorado. La IA actuará por todos los países enemigos. Tu objetivo: dominar el mayor número de territorios posible. ¡Que la Doctrina de Hierro guíe tu campaña, Solemne!'
            },
        ];

        // Cachear elementos del DOM
        this.overlay       = document.getElementById('tutorial-overlay');
        this.stepNumEl     = document.getElementById('tut-step-num');
        this.stepTotalEl   = document.getElementById('tut-step-total');
        this.iconEl        = document.getElementById('tut-icon');
        this.titleEl       = document.getElementById('tut-title');
        this.bodyEl        = document.getElementById('tut-body');
        this.nextBtn       = document.getElementById('btn-tut-next');
        this.skipBtn       = document.getElementById('btn-tut-skip');

        if (this.stepTotalEl) this.stepTotalEl.textContent = this.steps.length;

        // Enlazar botones
        if (this.nextBtn)  this.nextBtn.addEventListener('click', () => this.advance());
        if (this.skipBtn)  this.skipBtn.addEventListener('click', () => this.complete());
    }

    /**
     * Inicia el tutorial desde el primer paso.
     */
    start() {
        this.currentStep = 0;
        this._render();
        if (this.overlay) {
            this.overlay.classList.remove('hidden');
            this.overlay.classList.add('active');
        }
    }

    /**
     * Avanza al siguiente paso o completa el tutorial si es el último.
     */
    advance() {
        this.currentStep++;
        if (this.currentStep >= this.steps.length) {
            this.complete();
        } else {
            this._render();
        }
    }

    /**
     * Finaliza el tutorial y ejecuta el callback de compleción.
     */
    complete() {
        if (this.overlay) {
            this.overlay.classList.add('hidden');
            this.overlay.classList.remove('active');
        }
        this.onComplete();
    }

    /**
     * Renderiza el paso actual en el DOM.
     */
    _render() {
        const step = this.steps[this.currentStep];
        if (!step) return;

        if (this.stepNumEl)  this.stepNumEl.textContent  = this.currentStep + 1;
        if (this.iconEl)     this.iconEl.textContent      = step.icon;
        if (this.titleEl)    this.titleEl.textContent     = step.title;
        if (this.bodyEl)     this.bodyEl.textContent      = step.body;

        // Cambiar texto del botón en el último paso
        if (this.nextBtn) {
            this.nextBtn.textContent = this.currentStep >= this.steps.length - 1
                ? '¡Empezar! 🚀'
                : 'Continuar →';
        }
    }
}
