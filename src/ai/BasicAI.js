/**
 * BasicAI.js — IRON DOCTRINE
 * 
 * Inteligencia artificial básica para naciones controladas por el sistema.
 * La IA toma decisiones heurísticas por turno:
 * 
 *   1. Si tiene tropas suficientes y territorios vecinos débiles: ATACA.
 *   2. Si está baja de tropas: RECLUTA (si tiene dinero).
 *   3. Si su beligerancia es baja y tiene vecinos con buena relación: intenta ALIANZA.
 *   4. Si no puede hacer nada útil: PASA.
 * 
 * Para escenarios espaciales, los Nativos tienen comportamiento más agresivo.
 */
class BasicAI {
    /**
     * @param {Territory[]}             territories
     * @param {Object<string, Country>} countries
     * @param {CombatSystem}            combatSystem
     * @param {EconomySystem}           economySystem
     * @param {DiplomacySystem}         diplomacySystem
     * @param {Function}                logCallback - Función para registrar eventos en la bitácora
     */
    constructor(territories, countries, combatSystem, economySystem, diplomacySystem, logCallback) {
        this.territories    = territories;
        this.countries      = countries;
        this.combat         = combatSystem;
        this.economy        = economySystem;
        this.diplomacy      = diplomacySystem;
        this.log            = logCallback || (() => {});

        this.attackThreshold  = 6;  // Tropas mínimas propias para atacar
        this.recruitThreshold = 4;  // Tropas mínimas antes de reclutar
    }

    /**
     * Ejecuta el turno completo de la IA para todos los países controlados.
     * @param {string} playerCountryId - ID del país del jugador (para omitirlo)
     */
    runAITurns(playerCountryId) {
        const aiIds = Object.keys(this.countries).filter(id =>
            this.countries[id].isAI && id !== playerCountryId
        );

        aiIds.forEach(id => this._runSingleAI(id));
    }

    _runSingleAI(countryId) {
        const country   = this.countries[countryId];
        const myTerrs   = this.territories.filter(t => t.ownerId === countryId);
        if (myTerrs.length === 0) return;

        const isNative = countryId === 'NAT';

        // ── Reclutamiento ──────────────────────────────────────────────────────
        myTerrs.forEach(t => {
            if (t.units <= this.recruitThreshold && country.treasury >= 20) {
                const recruitAmount = isNative ? 4 : 3;
                const result = this.economy.recruit(country, t, recruitAmount);
                if (result.success) {
                    // Silencioso — no abarrota la bitácora
                }
            }
        });

        // ── Combate ────────────────────────────────────────────────────────────
        // Prioriza atacar territorios vecinos débiles
        let attacked = false;
        for (const territory of this._shuffle([...myTerrs])) {
            if (attacked) break;
            if (territory.units < this.attackThreshold && !isNative) continue;

            for (const neighborId of territory.neighbors) {
                const neighbor = this.territories.find(t => t.id === neighborId);
                if (!neighbor) continue;
                if (neighbor.ownerId === countryId) continue;

                // No atacar aliados
                if (country.isAlliedWith(neighbor.ownerId)) continue;

                // Analizar si conviene el ataque
                const advantage = isNative ? 1.3 : 1.0;
                const shouldAttack = territory.units > neighbor.units * (isNative ? 0.8 : 1.2);

                if (!shouldAttack) continue;

                // Ejecutar combate
                const result = this.combat.resolveCombat(territory, neighbor);
                territory.modifyUnits(-result.attackerLosses);
                neighbor.modifyUnits(-result.defenderLosses);

                if (result.attackerWins) {
                    const prevOwner = neighbor.ownerId;
                    const survivors = Math.max(1, territory.units - 1);

                    neighbor.setOwner(countryId);
                    neighbor.modifyUnits(territory.units - survivors);
                    territory.units = survivors;

                    country.increaseBelligerence(8);

                    // Penalizar relación con el país conquistado
                    if (prevOwner !== 'NEUTRAL' && this.countries[prevOwner]) {
                        country.modifyRelation(prevOwner, -15);
                        this.countries[prevOwner].modifyRelation(countryId, -15);
                    }

                    this.log(`${country.name} conquistó ${neighbor.name}.`, 'ai-msg');
                }

                attacked = true;
                break;
            }
        }

        // ── Diplomacia (para IA no nativa) ─────────────────────────────────────
        if (!isNative && !attacked && Math.random() < 0.05) {
            const ids = Object.keys(this.countries).filter(id => id !== countryId && !this.countries[id].isAI === false);
            for (const otherId of this._shuffle(ids)) {
                const relation = country.getRelation(otherId);
                if (relation >= 60 && !country.isAlliedWith(otherId)) {
                    const result = this.diplomacy.proposeAlliance(country, this.countries[otherId]);
                    if (result.success) {
                        this.log(`${country.name} y ${this.countries[otherId].name} firmaron alianza.`, 'ai-msg');
                        break;
                    }
                }
            }
        }
    }

    _shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }
}
