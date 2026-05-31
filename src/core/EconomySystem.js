/**
 * EconomySystem.js — IRON DOCTRINE
 * 
 * Gestiona el ciclo económico por turno.
 * Cada territorio genera ingresos según su baseIncome y los bonificadores activos.
 * El sistema también gestiona la penalización por quiebra.
 */
class EconomySystem {
    constructor() {
        this.incomePerTerritory = 1; // Bonificador fijo adicional por territorio
    }

    /**
     * Calcula y aplica los ingresos del turno para un país dado.
     * @param {Country}     country     - País a procesar
     * @param {Territory[]} territories - Todos los territorios del juego
     * @returns {number} - Ingresos totales generados
     */
    processTurnIncome(country, territories) {
        const owned = territories.filter(t => t.ownerId === country.id);
        if (owned.length === 0) return 0;

        const total = owned.reduce((sum, t) => sum + t.baseIncome + this.incomePerTerritory, 0);
        country.addGold(total);
        return total;
    }

    /**
     * Calcula (sin aplicar) el ingreso por turno de un país.
     * Útil para la interfaz de usuario.
     * @param {Country}     country
     * @param {Territory[]} territories
     * @returns {number}
     */
    calculateIncome(country, territories) {
        const owned = territories.filter(t => t.ownerId === country.id);
        return owned.reduce((sum, t) => sum + t.baseIncome + this.incomePerTerritory, 0);
    }

    /**
     * Calcula el costo de reclutar tropas.
     * @param {number} units - Cantidad de unidades a reclutar
     * @returns {number}
     */
    getRecruitCost(units) {
        return units * 10;
    }

    /**
     * Intenta reclutar tropas en un territorio.
     * @param {Country}   country   - País pagador
     * @param {Territory} territory - Territorio donde se recluta
     * @param {number}    units     - Cantidad a reclutar
     * @returns {{ success: boolean, message: string }}
     */
    recruit(country, territory, units) {
        const cost = this.getRecruitCost(units);

        if (country.treasury < cost) {
            return { success: false, message: `Fondos insuficientes. Necesitas ${cost} ¤ (tienes ${country.treasury} ¤).` };
        }
        if (units <= 0) {
            return { success: false, message: 'El número de unidades debe ser mayor a 0.' };
        }

        country.spendGold(cost);
        territory.modifyUnits(units);

        return {
            success: true,
            message: `✚ ${units} tropas reclutadas en ${territory.name}. Costo: ${cost} ¤.`
        };
    }
}
