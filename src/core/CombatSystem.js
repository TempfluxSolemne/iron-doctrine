/**
 * CombatSystem.js — IRON DOCTRINE
 * 
 * Sistema de combate probabilístico.
 * El resultado está determinado parcialmente por la cantidad de tropas
 * y parcialmente por un factor de azar, haciendo el combate estratégico
 * pero no completamente predecible.
 */
class CombatSystem {
    /**
     * @param {number} attackerAdvantage - Factor multiplicador del atacante (base 1.0)
     * @param {number} randomFactor      - Máximo porcentaje de variación aleatoria (0..1)
     */
    constructor(attackerAdvantage = 1.0, randomFactor = 0.25) {
        this.attackerAdvantage = attackerAdvantage;
        this.randomFactor      = randomFactor;
        this.minSurvivors      = 1; // El atacante siempre mantiene al menos 1 tropa
    }

    /**
     * Simula un combate entre el atacante y el defensor.
     * 
     * Fórmula:
     *   fuerzaAtaque  = unidades * attackerAdvantage * (1 + rand)
     *   fuerzaDefensa = unidades * (1 + rand)
     * 
     * El vencedor es el que tenga mayor fuerza efectiva.
     * Las pérdidas se calculan proporcionalmente a la fuerza del oponente.
     * 
     * @param {Territory} attacker - Territorio atacante
     * @param {Territory} defender - Territorio defensor
     * @returns {{ attackerWins: boolean, attackerLosses: number, defenderLosses: number, message: string }}
     */
    resolveCombat(attacker, defender) {
        const rand = () => 1 + (Math.random() - 0.5) * 2 * this.randomFactor;

        const attackPower  = attacker.units * this.attackerAdvantage * rand();
        const defensePower = defender.units * rand();

        const attackerWins = attackPower > defensePower;

        let attackerLosses;
        let defenderLosses;

        if (attackerWins) {
            // El atacante gana: el defensor es eliminado; el atacante pierde en proporción a la defensa
            defenderLosses = defender.units;
            attackerLosses = Math.max(1, Math.floor(defender.units * (0.3 + Math.random() * 0.3)));
        } else {
            // El defensor gana: el atacante pierde la mayoría de tropas
            attackerLosses = attacker.units - this.minSurvivors;
            defenderLosses = Math.max(1, Math.floor(attacker.units * (0.2 + Math.random() * 0.2)));
        }

        const message = attackerWins
            ? `⚔ Victoria: ${attacker.name} conquista ${defender.name}. Bajas: atacante −${attackerLosses}, defensor −${defenderLosses}.`
            : `🛡 Derrota: ${defender.name} repele el ataque desde ${attacker.name}. Bajas: atacante −${attackerLosses}, defensor −${defenderLosses}.`;

        return { attackerWins, attackerLosses, defenderLosses, message };
    }
}
