/**
 * Territory.js — IRON DOCTRINE
 * 
 * Modelo de datos para una provincia o territorio del mapa.
 * Gestiona geometría, soberanía, tropas y rutas de movimiento.
 */
class Territory {
    /**
     * @param {string}   id         - Identificador único (ej. 'T01').
     * @param {string}   name       - Nombre geográfico de la provincia.
     * @param {Array}    vertices   - Lista de puntos {x,y} que forman el polígono.
     * @param {{x,y}}    center     - Centro geométrico para etiquetas.
     * @param {string[]} neighbors  - IDs de territorios adyacentes.
     * @param {number}   baseIncome - Oro base generado por turno.
     */
    constructor(id, name, vertices, center, neighbors = [], baseIncome = 5) {
        this.id = id;
        this.name = name;
        this.vertices = vertices;
        this.center = center;
        this.neighbors = neighbors;
        this.baseIncome = baseIncome;

        this.ownerId = 'NEUTRAL';
        this.units = 2;

        // Metadatos de grilla para detectar vecinos y rutas
        this._gridCol = 0;
        this._gridRow = 0;
        // Indica si la conexión con algún vecino es marítima (punteada en mapa)
        this.maritimeNeighbors = [];

        // Expansiones futuras
        this.unrest = 0;
        this.infrastructureLevel = 1;
        this.strategicResource = null;
    }

    setOwner(ownerId) { this.ownerId = ownerId; }

    modifyUnits(delta) { this.units = Math.max(0, this.units + delta); }

    /**
     * Detecta si el punto (x,y) está dentro del polígono usando Ray-Casting.
     * @param {number} x
     * @param {number} y
     * @returns {boolean}
     */
    containsPoint(x, y) {
        let inside = false;
        const n = this.vertices.length;
        for (let i = 0, j = n - 1; i < n; j = i++) {
            const xi = this.vertices[i].x, yi = this.vertices[i].y;
            const xj = this.vertices[j].x, yj = this.vertices[j].y;
            const intersect = ((yi > y) !== (yj > y))
                && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
            if (intersect) inside = !inside;
        }
        return inside;
    }

    isNeighborOf(territoryId) { return this.neighbors.includes(territoryId); }
}
