/**
 * DiplomacySystem.js — IRON DOCTRINE
 * 
 * Gestiona las acciones diplomáticas activas entre naciones:
 *   - Envío de regalos (mejora relación)
 *   - Lanzamiento de insultos (deteriora relación)
 *   - Propuesta y aceptación de alianzas
 *   - Efectos pasivos de beligerancia sobre las relaciones internacionales
 *   - Generación de etiquetas de relación legibles
 */
class DiplomacySystem {
    constructor() {
        this.giftCost           = 25;  // Oro que cuesta enviar un regalo
        this.giftRelationBonus  = 15;  // Mejora en la relación con el destinatario
        this.insultRelationMalus= -20; // Empeoramiento al lanzar un insulto
        this.allianceThreshold  = 60;  // Relación mínima para proponer alianza
    }

    // ── Acciones del Jugador ──────────────────────────────────────────────────

    /**
     * El jugador envía un regalo diplomático a otro país.
     * Costo: 25 de oro. Efecto: +15 de relación bilateral.
     * 
     * @param {Country}   sender   - País emisor (jugador)
     * @param {Country}   receiver - País receptor
     * @returns {{ success: boolean, message: string }}
     */
    sendGift(sender, receiver) {
        if (sender.treasury < this.giftCost) {
            return { success: false, message: `Tesoro insuficiente. Se requieren ${this.giftCost} ¤.` };
        }

        sender.spendGold(this.giftCost);
        sender.modifyRelation(receiver.id, this.giftRelationBonus);
        receiver.modifyRelation(sender.id, this.giftRelationBonus);

        return {
            success: true,
            message: `🎁 Regalo enviado a ${receiver.name}. Relación mejorada +${this.giftRelationBonus}.`
        };
    }

    /**
     * El jugador lanza un insulto diplomático a otro país.
     * Sin costo económico, pero empeora significativamente las relaciones.
     * 
     * @param {Country} sender
     * @param {Country} receiver
     * @returns {{ success: boolean, message: string }}
     */
    sendInsult(sender, receiver) {
        sender.modifyRelation(receiver.id, this.insultRelationMalus);
        receiver.modifyRelation(sender.id, this.insultRelationMalus);

        return {
            success: true,
            message: `👊 Insulto diplomático lanzado a ${receiver.name}. Relación deteriorada ${this.insultRelationMalus}.`
        };
    }

    /**
     * El jugador propone una alianza formal a otro país.
     * Requiere que la relación bilateral supere el umbral mínimo.
     * 
     * @param {Country} proposer
     * @param {Country} target
     * @returns {{ success: boolean, message: string }}
     */
    proposeAlliance(proposer, target) {
        const relation = proposer.getRelation(target.id);

        if (relation < this.allianceThreshold) {
            return {
                success: false,
                message: `La relación con ${target.name} (${relation}) es insuficiente para una alianza. Mínimo requerido: ${this.allianceThreshold}.`
            };
        }

        if (proposer.isAlliedWith(target.id)) {
            return { success: false, message: `Ya existe una alianza activa con ${target.name}.` };
        }

        // Establecer la alianza bilateralmente
        proposer.formAlliance(target.id);
        target.formAlliance(proposer.id);

        return {
            success: true,
            message: `🤝 Alianza formal establecida con ${target.name}. Ninguno atacará al otro.`
        };
    }

    // ── Efectos Pasivos ───────────────────────────────────────────────────────

    /**
     * Aplica los efectos pasivos de la beligerancia de todas las naciones al final del turno.
     * Una beligerancia alta deteriora pasivamente las relaciones diplomáticas con el resto.
     * 
     * @param {Object<string, Country>} countries
     */
    applyBelligerenceEffects(countries) {
        const ids = Object.keys(countries);

        ids.forEach(id => {
            const country = countries[id];

            // La beligerancia decae 2 puntos por turno (tiempo de paz)
            country.decayBelligerence();

            // Si la beligerancia es alta, deteriora relaciones con todos en 1 punto
            if (country.belligerence >= 40) {
                const penalty = Math.floor(country.belligerence / 20);
                ids.forEach(otherId => {
                    if (otherId !== id) {
                        country.modifyRelation(otherId, -penalty);
                        countries[otherId].modifyRelation(id, -penalty);
                    }
                });
            }
        });
    }

    // ── Utilidades de Etiquetado ──────────────────────────────────────────────

    /**
     * Devuelve una etiqueta descriptiva de la relación entre dos naciones.
     * @param {number} value - Valor de relación entre -100 y +100.
     * @returns {string}
     */
    getRelationLabel(value) {
        if (value >=  80) return 'Aliado';
        if (value >=  40) return 'Amistoso';
        if (value >=  10) return 'Neutral';
        if (value >= -20) return 'Suspicaz';
        if (value >= -60) return 'Hostil';
        return 'Enemigo Declarado';
    }

    /**
     * Devuelve el color representativo de la relación.
     * @param {number} value
     * @returns {string}
     */
    getRelationColor(value) {
        if (value >= 60)  return '#10b981';
        if (value >= 20)  return '#34d399';
        if (value >= -20) return '#6b7280';
        if (value >= -60) return '#f59e0b';
        return '#ef4444';
    }

    /**
     * Calcula el ancho porcentual de la barra de relación (0% a 100%).
     * -100 → 0%, 0 → 50%, +100 → 100%.
     * @param {number} value
     * @returns {number} 0..100
     */
    getRelationBarPercent(value) {
        return Math.round(((value + 100) / 200) * 100);
    }
}
