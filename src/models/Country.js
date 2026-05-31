/**
 * Country.js — IRON DOCTRINE
 * 
 * Modelo de datos para una nación soberana.
 * Gestiona el estado financiero, diplomático y la identidad histórica del país.
 */
class Country {
    /**
     * @param {string} id         - Identificador único de 3 letras (ej. 'RUS').
     * @param {string} name       - Nombre de la nación en la era actual.
     * @param {string} color      - Color hexadecimal del territorio en el mapa.
     * @param {number} treasury   - Oro inicial en la tesorería.
     * @param {boolean} isAI      - True si es controlado por la IA.
     */
    constructor(id, name, color, treasury = 150, isAI = true) {
        this.id = id;
        this.name = name;
        this.color = color;
        this.treasury = treasury;
        this.isAI = isAI;

        // ── Diplomacia ──────────────────────────────────────────────────────
        // Mapa de relaciones bilaterales: {countryId: valor -100 a +100}
        this.diplomacyRelations = {};
        // Lista de IDs de países con los que existe un pacto de alianza activo
        this.alliances = [];

        // ── Reputación Internacional ────────────────────────────────────────
        // 0 = pacífico, 100 = extremadamente agresivo (beligerante)
        // Cada conquista sube este valor; el tiempo lo reduce lentamente.
        this.belligerence = 0;

        // ── Expansión futura ────────────────────────────────────────────────
        this.techPoints = 0;
        this.techLevel = 1;
    }

    // ── Economía ──────────────────────────────────────────────────────────────

    addGold(amount) { this.treasury += amount; }

    spendGold(amount) { this.treasury -= amount; }

    isBankrupt() { return this.treasury < 0; }

    // ── Diplomacia ────────────────────────────────────────────────────────────

    /**
     * Inicializa las relaciones con todos los demás países en un valor neutral (0 ± pequeña variación).
     * @param {string[]} otherIds
     */
    initializeDiplomacy(otherIds) {
        otherIds.forEach(id => {
            if (id !== this.id) {
                // Pequeña variación inicial de simpatía aleatoria
                this.diplomacyRelations[id] = Math.floor(Math.random() * 21) - 10;
            }
        });
    }

    /**
     * Modifica la relación con otro país, manteniendo el rango [-100, +100].
     * @param {string} countryId
     * @param {number} delta
     */
    modifyRelation(countryId, delta) {
        if (this.diplomacyRelations[countryId] !== undefined) {
            this.diplomacyRelations[countryId] = Math.max(-100, Math.min(100,
                this.diplomacyRelations[countryId] + delta
            ));
        }
    }

    /**
     * Devuelve el valor de relación con otro país.
     * @param {string} countryId
     * @returns {number}
     */
    getRelation(countryId) {
        return this.diplomacyRelations[countryId] ?? 0;
    }

    /**
     * Establece una alianza formal con otro país.
     * @param {string} countryId
     */
    formAlliance(countryId) {
        if (!this.alliances.includes(countryId)) {
            this.alliances.push(countryId);
        }
    }

    /**
     * Rompe la alianza con otro país.
     * @param {string} countryId
     */
    breakAlliance(countryId) {
        this.alliances = this.alliances.filter(id => id !== countryId);
    }

    /**
     * Verifica si hay alianza activa con otro país.
     * @param {string} countryId
     * @returns {boolean}
     */
    isAlliedWith(countryId) {
        return this.alliances.includes(countryId);
    }

    // ── Reputación ────────────────────────────────────────────────────────────

    /**
     * Incrementa la beligerancia tras una conquista.
     * @param {number} amount
     */
    increaseBelligerence(amount = 8) {
        this.belligerence = Math.min(100, this.belligerence + amount);
    }

    /**
     * Reduce pasivamente la beligerancia con el paso del tiempo (un turno de paz).
     */
    decayBelligerence() {
        this.belligerence = Math.max(0, this.belligerence - 2);
    }

    /**
     * Devuelve una etiqueta de reputación legible basada en la beligerancia actual.
     * @returns {string}
     */
    getReputationLabel() {
        if (this.belligerence < 15)  return 'Pacifista';
        if (this.belligerence < 35)  return 'Neutral';
        if (this.belligerence < 65)  return 'Agresivo';
        return 'Beligerante';
    }

    /**
     * Devuelve la clase CSS correspondiente a la reputación actual.
     * @returns {string}
     */
    getReputationClass() {
        if (this.belligerence < 15)  return 'pacifist';
        if (this.belligerence < 35)  return 'neutral';
        if (this.belligerence < 65)  return 'aggressive';
        return 'warmonger';
    }
}
