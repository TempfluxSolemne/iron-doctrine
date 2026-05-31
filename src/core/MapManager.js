/**
 * MapManager.js — IRON DOCTRINE
 * 
 * Generador de mapas procedimentales basado en máscaras geográficas.
 * Soporta los escenarios: 'earth', 'moon', 'mars'.
 * 
 * Proceso de generación:
 * 1. Seleccionar la máscara correcta según el escenario.
 * 2. Crear la grilla de vértices perturbados (jitter).
 * 3. Clasificar celdas según la máscara (tierra/océano).
 * 4. Detectar vecinos ortogonales y diagonales.
 * 5. Distribuir las naciones asignándoles territorios de forma contigua.
 */
class MapManager {
    /**
     * @param {number} width    - Ancho lógico del canvas.
     * @param {number} height   - Alto lógico del canvas.
     * @param {string} scenario - 'earth' | 'moon' | 'mars'
     * @param {string} era      - 'ancient' | 'imperial' | 'modern'
     */
    constructor(width = 1200, height = 750, scenario = 'earth', era = 'imperial') {
        this.width    = width;
        this.height   = height;
        this.scenario = scenario;
        this.era      = era;

        this.cols = 16;
        this.rows = 10;
        this.jitter = 0.28; // Factor de perturbación de vértices

        this.territories = [];
        this.oceanCells  = [];
        this.countries   = {};

        // Seleccionar máscara según el escenario
        const masks = { earth: WORLD_MAP_MASK, moon: MOON_MAP_MASK, mars: MARS_MAP_MASK };
        this.mask = masks[scenario] || WORLD_MAP_MASK;
    }

    /**
     * Ejecuta la generación completa del mapa.
     * @returns {{ territories, countries, oceanCells }}
     */
    generateMap() {
        this._initCountries();
        const vGrid = this._createJitteredVertices();
        this._buildCells(vGrid);
        this._detectNeighbors();
        this._distributeTerritories();
        return { territories: this.territories, countries: this.countries, oceanCells: this.oceanCells };
    }

    // ── Países ────────────────────────────────────────────────────────────────

    _initCountries() {
        // Seleccionar las naciones según el escenario
        let nationDefs = [];

        if (this.scenario === 'earth') {
            nationDefs = NATIONS_DATA.filter(n => n.scenario === 'earth');
        } else {
            // Escenarios espaciales: las 5 superpotencias humanas + nativos
            const spaceNations = [
                { id: 'RUS', color: '#4a6fa5', names: { ancient: 'Rusia', imperial: 'Imperio Ruso', modern: 'Rusia' }, homeCol: 3, homeRow: 2, scenario: 'space' },
                { id: 'USA', color: '#c0392b', names: { ancient: 'EE.UU.', imperial: 'EE.UU.', modern: 'EE.UU.' }, homeCol: 13, homeRow: 2, scenario: 'space' },
                { id: 'UK',  color: '#1a5276', names: { ancient: 'R.U.', imperial: 'Reino Unido', modern: 'Reino Unido' }, homeCol: 3, homeRow: 7, scenario: 'space' },
                { id: 'FRA', color: '#1f618d', names: { ancient: 'Francia', imperial: 'Imperio Francés', modern: 'Francia' }, homeCol: 13, homeRow: 7, scenario: 'space' },
                { id: 'CHN', color: '#cb4335', names: { ancient: 'China', imperial: 'China', modern: 'China' }, homeCol: 8, homeRow: 8, scenario: 'space' },
            ];

            const nativeName = this.scenario === 'moon' ? 'Nativos Lunares' : 'Nativos Marcianos';
            const nativeColor = this.scenario === 'moon' ? '#7f8c8d' : '#8d4a2c';
            spaceNations.push({ id: 'NAT', color: nativeColor, names: { ancient: nativeName, imperial: nativeName, modern: nativeName }, homeCol: 8, homeRow: 4, scenario: 'space' });

            nationDefs = spaceNations;
        }

        nationDefs.forEach(def => {
            const name = def.names[this.era] || def.names.imperial;
            this.countries[def.id] = new Country(def.id, name, def.color, 150, true);
            // Guardar datos de la nación para la distribución de territorios
            this.countries[def.id]._homeCol = def.homeCol;
            this.countries[def.id]._homeRow = def.homeRow;
        });

        // Inicializar diplomacia entre todos los países
        const ids = Object.keys(this.countries);
        ids.forEach(id => this.countries[id].initializeDiplomacy(ids));
    }

    // ── Generación de Vértices ────────────────────────────────────────────────

    _createJitteredVertices() {
        const vCols = this.cols + 1;
        const vRows = this.rows + 1;
        const cw = this.width  / this.cols;
        const ch = this.height / this.rows;
        const grid = [];

        for (let c = 0; c < vCols; c++) {
            grid[c] = [];
            for (let r = 0; r < vRows; r++) {
                let x = c * cw;
                let y = r * ch;

                // Solo perturbar vértices interiores
                if (c > 0 && c < this.cols && r > 0 && r < this.rows) {
                    x += (Math.random() - 0.5) * this.jitter * cw;
                    y += (Math.random() - 0.5) * this.jitter * ch;
                }

                grid[c][r] = { x, y };
            }
        }
        return grid;
    }

    // ── Construcción de Celdas ────────────────────────────────────────────────

    _buildCells(vGrid) {
        let landCounter = 1;

        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const v1 = vGrid[c][r];
                const v2 = vGrid[c+1][r];
                const v3 = vGrid[c+1][r+1];
                const v4 = vGrid[c][r+1];
                const vertices = [v1, v2, v3, v4];

                const cx = (v1.x + v2.x + v3.x + v4.x) / 4;
                const cy = (v1.y + v2.y + v3.y + v4.y) / 4;
                const center = { x: cx, y: cy };

                const isBorder = (c === 0 || c === this.cols - 1 || r === 0 || r === this.rows - 1);
                const maskVal  = this.mask[r] && this.mask[r][c] !== undefined ? this.mask[r][c] : 0;

                if (isBorder || maskVal === 0) {
                    this.oceanCells.push({ col: c, row: r, vertices, center });
                } else {
                    const id   = `T${landCounter.toString().padStart(2, '0')}`;
                    const name = getProvinceName(c, r);
                    const income = Math.floor(Math.random() * 4) + 4;

                    const t = new Territory(id, name, vertices, center, [], income);
                    t._gridCol = c;
                    t._gridRow = r;

                    this.territories.push(t);
                    landCounter++;
                }
            }
        }
    }

    // ── Detección de Vecinos ──────────────────────────────────────────────────

    _detectNeighbors() {
        for (let i = 0; i < this.territories.length; i++) {
            const a = this.territories[i];
            for (let j = i + 1; j < this.territories.length; j++) {
                const b = this.territories[j];
                const dc = Math.abs(a._gridCol - b._gridCol);
                const dr = Math.abs(a._gridRow - b._gridRow);

                // Adyacencia ortogonal (frontera directa)
                if ((dc === 1 && dr === 0) || (dc === 0 && dr === 1)) {
                    a.neighbors.push(b.id);
                    b.neighbors.push(a.id);
                }
            }
        }
    }

    // ── Distribución de Territorios ───────────────────────────────────────────

    _distributeTerritories() {
        const countryIds = Object.keys(this.countries);
        const available  = [...this.territories];

        // 1. Asignar capital a cada país buscando la celda más cercana a su homeCol/homeRow
        countryIds.forEach(cid => {
            const country = this.countries[cid];
            let best = null, bestDist = Infinity;

            available.forEach(t => {
                const dc = t._gridCol - country._homeCol;
                const dr = t._gridRow - country._homeRow;
                const dist = Math.sqrt(dc*dc + dr*dr);
                if (dist < bestDist) { bestDist = dist; best = t; }
            });

            if (best) {
                best.setOwner(cid);
                best.units = 10;
                // Eliminar de disponibles
                const idx = available.indexOf(best);
                if (idx > -1) available.splice(idx, 1);
            }
        });

        // 2. Asignar un segundo territorio adyacente a cada capital
        countryIds.forEach(cid => {
            const myTerrs = this.territories.filter(t => t.ownerId === cid);
            if (myTerrs.length === 0) return;
            const capital = myTerrs[0];

            for (const neighborId of capital.neighbors) {
                const neighbor = available.find(t => t.id === neighborId);
                if (neighbor) {
                    neighbor.setOwner(cid);
                    neighbor.units = 6;
                    const idx = available.indexOf(neighbor);
                    if (idx > -1) available.splice(idx, 1);
                    break;
                }
            }
        });

        // 3. El resto de territorios permanecen NEUTRAL con guarnición débil
        available.forEach(t => {
            t.setOwner('NEUTRAL');
            t.units = Math.floor(Math.random() * 3) + 2;
        });
    }

    // ── Utilidades ────────────────────────────────────────────────────────────

    static shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }
}
