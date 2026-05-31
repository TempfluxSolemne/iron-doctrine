/**
 * MapRenderer.js — IRON DOCTRINE
 * 
 * Renderizador del mapa 2D en Canvas.
 * Gestiona la cámara (paneo, zoom), el dibujado de territorios, etiquetas,
 * insignias de tropas, vectores de acción (ataque y movimiento) y los
 * estilos visuales adaptados al escenario actual (Tierra / Luna / Marte).
 */
class MapRenderer {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {Territory[]}       territories
     * @param {Array}             oceanCells
     * @param {Object}            countries
     * @param {string}            scenario - 'earth' | 'moon' | 'mars'
     */
    constructor(canvas, territories, oceanCells, countries, scenario = 'earth') {
        this.canvas      = canvas;
        this.ctx         = canvas.getContext('2d');
        this.territories = territories;
        this.oceanCells  = oceanCells;
        this.countries   = countries;
        this.scenario    = scenario;

        // ── Cámara ──────────────────────────────────────────────────────────
        this.zoom   = 1.0;
        this.minZ   = 0.4;
        this.maxZ   = 4.0;
        this.panX   = 0;
        this.panY   = 0;

        // ── Estado de Interacción ────────────────────────────────────────────
        this.hoveredTerritory  = null;
        this.selectedTerritory = null;

        // 'none' | 'attack' | 'move'
        this.actionMode = 'none';

        // ── Estilos por Escenario ────────────────────────────────────────────
        const themes = {
            earth: {
                ocean:          '#091428',
                oceanBorder:    '#0c1a30',
                neutralFill:    '#1a2340',
                borderDefault:  '#0a0f1e',
                borderSelected: '#3b82f6',
                borderHover:    '#fde047',
                textColor:      '#e2e8f0',
                badgeBg:        'rgba(6,9,22,0.9)',
                badgeBorder:    'rgba(255,255,255,0.15)',
            },
            moon: {
                ocean:          '#0c0c12',
                oceanBorder:    '#141420',
                neutralFill:    '#2a2a38',
                borderDefault:  '#1a1a28',
                borderSelected: '#60a5fa',
                borderHover:    '#f8fafc',
                textColor:      '#cbd5e1',
                badgeBg:        'rgba(8,8,14,0.9)',
                badgeBorder:    'rgba(200,200,220,0.2)',
            },
            mars: {
                ocean:          '#120808',
                oceanBorder:    '#1c0c0c',
                neutralFill:    '#3d1a0a',
                borderDefault:  '#1a0a06',
                borderSelected: '#fb923c',
                borderHover:    '#fde047',
                textColor:      '#fed7aa',
                badgeBg:        'rgba(12,4,4,0.9)',
                badgeBorder:    'rgba(250,150,100,0.2)',
            },
        };
        this.theme = themes[scenario] || themes.earth;

        this.resize();
        window.addEventListener('resize', () => this.resize());
    }

    /**
     * Ajusta el canvas al tamaño del contenedor con soporte de alta densidad de píxeles (DPR).
     */
    resize() {
        const rect = this.canvas.parentElement.getBoundingClientRect();
        const dpr  = window.devicePixelRatio || 1;

        this.canvas.width  = rect.width  * dpr;
        this.canvas.height = rect.height * dpr;
        this.logW = rect.width;
        this.logH = rect.height;

        this.ctx.scale(dpr, dpr);
        this.draw();
    }

    // ══════════════════════════════════════════════════════════════════════════
    // RENDERIZADO PRINCIPAL
    // ══════════════════════════════════════════════════════════════════════════

    draw() {
        const ctx = this.ctx;

        // Limpiar fondo
        ctx.fillStyle = this.theme.ocean;
        ctx.fillRect(0, 0, this.logW, this.logH);

        // Fondo estilizado para escenarios espaciales (estrellas)
        if (this.scenario === 'moon' || this.scenario === 'mars') {
            this._drawStarfield();
        }

        ctx.save();
        ctx.translate(this.panX, this.panY);
        ctx.scale(this.zoom, this.zoom);

        this._drawOcean();
        this._drawLand();
        this._drawBorders();
        this._drawLabels();
        this._drawActionVectors();

        ctx.restore();
    }

    _drawStarfield() {
        const ctx = this.ctx;
        ctx.fillStyle = this.scenario === 'mars' ? '#ff6b35' : '#ffffff';
        ctx.globalAlpha = 0.15;

        // Usar semilla fija para posiciones estables entre frames
        const seed = 42;
        for (let i = 0; i < 120; i++) {
            const x = ((seed * (i * 7919 + 1)) % this.logW + this.logW) % this.logW;
            const y = ((seed * (i * 3571 + 1)) % this.logH + this.logH) % this.logH;
            const r = Math.random() < 0.05 ? 1.5 : 0.8;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1.0;
    }

    _drawOcean() {
        const ctx = this.ctx;
        ctx.fillStyle   = this.theme.ocean;
        ctx.strokeStyle = this.theme.oceanBorder;
        ctx.lineWidth   = 0.5;

        this.oceanCells.forEach(cell => {
            ctx.beginPath();
            ctx.moveTo(cell.vertices[0].x, cell.vertices[0].y);
            for (let i = 1; i < cell.vertices.length; i++) {
                ctx.lineTo(cell.vertices[i].x, cell.vertices[i].y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        });
    }

    _drawLand() {
        const ctx = this.ctx;

        this.territories.forEach(t => {
            ctx.beginPath();
            ctx.moveTo(t.vertices[0].x, t.vertices[0].y);
            for (let i = 1; i < t.vertices.length; i++) {
                ctx.lineTo(t.vertices[i].x, t.vertices[i].y);
            }
            ctx.closePath();

            // Color base
            let color = this.theme.neutralFill;
            if (t.ownerId !== 'NEUTRAL' && this.countries[t.ownerId]) {
                color = this.countries[t.ownerId].color;
            }

            // Ligero aclarado si está en hover o seleccionado
            if (this.hoveredTerritory && this.hoveredTerritory.id === t.id) {
                color = this._lightenColor(color, 18);
            }
            if (this.selectedTerritory && this.selectedTerritory.id === t.id) {
                color = this._lightenColor(color, 28);
            }

            ctx.fillStyle = color;
            ctx.fill();
        });
    }

    _drawBorders() {
        const ctx = this.ctx;

        this.territories.forEach(t => {
            ctx.beginPath();
            ctx.moveTo(t.vertices[0].x, t.vertices[0].y);
            for (let i = 1; i < t.vertices.length; i++) {
                ctx.lineTo(t.vertices[i].x, t.vertices[i].y);
            }
            ctx.closePath();

            let strokeColor = this.theme.borderDefault;
            let lineWidth   = 1.2;

            if (this.selectedTerritory && this.selectedTerritory.id === t.id) {
                strokeColor = this.theme.borderSelected;
                lineWidth   = 3.0;
            } else if (this.hoveredTerritory && this.hoveredTerritory.id === t.id) {
                strokeColor = this.theme.borderHover;
                lineWidth   = 2.0;
            }

            ctx.strokeStyle = strokeColor;
            ctx.lineWidth   = lineWidth;
            ctx.stroke();
        });
    }

    _drawLabels() {
        const ctx = this.ctx;

        this.territories.forEach(t => {
            const { x, y } = t.center;

            // ── Nombre de la provincia ──────────────────────────────────────
            ctx.fillStyle    = this.theme.textColor;
            ctx.font         = `600 8.5px Outfit`;
            ctx.textAlign    = 'center';
            ctx.textBaseline = 'bottom';
            ctx.shadowColor  = 'rgba(0,0,0,0.9)';
            ctx.shadowBlur   = 4;
            ctx.fillText(t.name.toUpperCase(), x, y - 8);
            ctx.shadowBlur   = 0;

            // ── Badge circular de tropas ────────────────────────────────────
            const r = 11;
            ctx.beginPath();
            ctx.arc(x, y + 7, r, 0, Math.PI * 2);
            ctx.fillStyle   = this.theme.badgeBg;
            ctx.strokeStyle = this.theme.badgeBorder;
            ctx.lineWidth   = 1;
            ctx.fill();
            ctx.stroke();

            // Número de tropas
            ctx.fillStyle    = t.units <= 1 ? '#ef4444' : this.theme.textColor;
            ctx.font         = `bold 11px "Share Tech Mono"`;
            ctx.textAlign    = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(t.units, x, y + 7);
        });
    }

    _drawActionVectors() {
        const ctx = this.ctx;
        if (this.actionMode === 'none') return;
        if (!this.selectedTerritory || !this.hoveredTerritory) return;

        const origin = this.selectedTerritory;
        const target = this.hoveredTerritory;

        if (!origin.isNeighborOf(target.id)) return;

        const isAttack = this.actionMode === 'attack';
        const isMove   = this.actionMode === 'move';

        // Solo mostrar el vector si el objetivo es válido
        if (isAttack && origin.ownerId === target.ownerId) return;
        if (isMove   && origin.ownerId !== target.ownerId) return;

        const start  = origin.center;
        const end    = target.center;
        const color  = isAttack ? '#ef4444' : '#10b981';

        // Línea de acción
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.strokeStyle  = color;
        ctx.lineWidth    = 3.5;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Punta de flecha
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const len   = 13;

        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(end.x - len * Math.cos(angle - Math.PI / 6), end.y - len * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(end.x - len * Math.cos(angle + Math.PI / 6), end.y - len * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CÁMARA E INTERACCIÓN
    // ══════════════════════════════════════════════════════════════════════════

    screenToWorld(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: (clientX - rect.left  - this.panX) / this.zoom,
            y: (clientY - rect.top   - this.panY) / this.zoom,
        };
    }

    updateHover(cx, cy) {
        const w = this.screenToWorld(cx, cy);
        let found = null;
        for (const t of this.territories) {
            if (t.containsPoint(w.x, w.y)) { found = t; break; }
        }
        if (this.hoveredTerritory !== found) {
            this.hoveredTerritory = found;
            this.draw();
        }
    }

    selectAt(cx, cy) {
        const w = this.screenToWorld(cx, cy);
        let found = null;
        for (const t of this.territories) {
            if (t.containsPoint(w.x, w.y)) { found = t; break; }
        }
        this.selectedTerritory = found;
        this.draw();
        return found;
    }

    panCamera(dx, dy) {
        this.panX += dx;
        this.panY += dy;
        this.draw();
    }

    adjustZoom(factor, mx, my) {
        const rect = this.canvas.getBoundingClientRect();
        const cx = mx - rect.left;
        const cy = my - rect.top;
        const wx = (cx - this.panX) / this.zoom;
        const wy = (cy - this.panY) / this.zoom;
        const newZ = Math.max(this.minZ, Math.min(this.maxZ, this.zoom * factor));
        this.panX = cx - wx * newZ;
        this.panY = cy - wy * newZ;
        this.zoom = newZ;
        this.draw();
    }

    resetCamera() {
        this.zoom = 1.0;
        this.panX = 0;
        this.panY = 0;
        this.draw();
    }

    // ══════════════════════════════════════════════════════════════════════════
    // UTILIDADES
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Aclara un color hexadecimal en una cantidad de luminosidad dada.
     * Usado para dar efecto de hover y selección sin colores adicionales.
     * @param {string} hex
     * @param {number} amount
     * @returns {string}
     */
    _lightenColor(hex, amount) {
        try {
            let c = hex.replace('#', '');
            if (c.length === 3) c = c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
            const num = parseInt(c, 16);
            const r = Math.min(255, ((num >> 16) & 0xff) + amount);
            const g = Math.min(255, ((num >>  8) & 0xff) + amount);
            const b = Math.min(255, ((num      ) & 0xff) + amount);
            return `rgb(${r},${g},${b})`;
        } catch (_) { return hex; }
    }
}
