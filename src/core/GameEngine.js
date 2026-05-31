/**
 * GameEngine.js — IRON DOCTRINE
 * 
 * Motor central del juego. Coordina todos los sistemas y la interfaz de usuario.
 * 
 * Responsabilidades:
 * - Inicializar y reiniciar el juego según el modo y la nación elegida
 * - Gestionar el ciclo de turnos (jugador y IA)
 * - Sincronizar la UI con el estado del juego
 * - Registrar eventos en la bitácora de campaña
 * - Gestionar los modos de acción (ataque / movilización)
 * - Detectar condición de victoria/derrota
 */
class GameEngine {
    constructor() {
        // ── Sistemas ─────────────────────────────────────────────────────────
        this.economySystem   = new EconomySystem();
        this.combatSystem    = new CombatSystem();
        this.diplomacySystem = new DiplomacySystem();

        // ── Estado de Partida ─────────────────────────────────────────────────
        this.territories        = [];
        this.countries          = {};
        this.playerCountryId    = null;
        this.selectedTerritory  = null;
        this.turn               = 1;
        this.maxTurns           = 120;
        this.scenario           = 'earth';
        this.era                = 'imperial';

        // Modo de acción activo: 'none' | 'attack' | 'move'
        this.actionMode         = 'none';
        this.sourceTerritory    = null;

        this.mapRenderer  = null;
        this.ai           = null;
        this.tutorial     = null;
        this.gameStarted  = false;

        // ── Elementos DOM ─────────────────────────────────────────────────────
        this._cacheElements();
        this._bindStaticEvents();
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CACHE Y BINDING DE EVENTOS ESTÁTICOS
    // ══════════════════════════════════════════════════════════════════════════

    _cacheElements() {
        // Sidebar
        this.el = {
            sidebarFlag:        document.getElementById('sidebar-flag'),
            countryName:        document.getElementById('sidebar-country-name'),
            turnInfo:           document.getElementById('sidebar-turn-info'),
            treasury:           document.getElementById('res-treasury'),
            income:             document.getElementById('res-income'),
            territories:        document.getElementById('res-territories'),
            army:               document.getElementById('res-army'),
            repBar:             document.getElementById('rep-bar-fill'),
            repLabel:           document.getElementById('rep-value-label'),

            noSelectionMsg:     document.getElementById('no-selection-msg'),
            territoryInfo:      document.getElementById('territory-info'),
            provFlag:           document.getElementById('prov-flag'),
            provName:           document.getElementById('prov-name'),
            provOwner:          document.getElementById('prov-owner'),
            provUnits:          document.getElementById('prov-units'),
            provIncome:         document.getElementById('prov-income'),
            provinceActions:    document.getElementById('province-actions'),
            recruitAmount:      document.getElementById('recruit-amount'),
            recruitCostDisplay: document.getElementById('recruit-cost-display'),
            btnRecruit:         document.getElementById('btn-recruit'),
            btnAttackMode:      document.getElementById('btn-attack-mode'),
            btnMoveMode:        document.getElementById('btn-move-mode'),
            actionInstruction:  document.getElementById('action-instruction'),

            diplomacyEmpty:     document.getElementById('diplomacy-empty'),
            diplomacyPanel:     document.getElementById('diplomacy-panel'),
            diploFlag:          document.getElementById('diplo-flag'),
            diploName:          document.getElementById('diplo-nation-name'),
            diploRelBadge:      document.getElementById('diplo-relation-badge'),
            diploScore:         document.getElementById('diplo-score'),
            diploBarFill:       document.getElementById('diplo-bar-fill'),
            btnDiploGift:       document.getElementById('btn-diplo-gift'),
            btnDiploInsult:     document.getElementById('btn-diplo-insult'),
            btnDiploAlliance:   document.getElementById('btn-diplo-alliance'),

            rankingList:        document.getElementById('ranking-list'),
            combatLog:          document.getElementById('combat-log-messages'),
            modeIndicator:      document.getElementById('mode-indicator'),
            modeLabel:          document.getElementById('mode-label'),
            modeHint:           document.getElementById('mode-hint'),
            eraLabel:           document.getElementById('era-label'),
            eraYear:            document.getElementById('era-year'),

            btnEndTurn:         document.getElementById('btn-end-turn'),
            btnToMenu:          document.getElementById('btn-to-menu'),
            gameover:           document.getElementById('gameover-overlay'),
            gameoverTitle:      document.getElementById('gameover-title'),
            gameoverMsg:        document.getElementById('gameover-message'),
        };
    }

    _bindStaticEvents() {
        // Botón finalizar turno
        this.el.btnEndTurn?.addEventListener('click', () => this._endPlayerTurn());

        // Botón volver al menú (en partida)
        this.el.btnToMenu?.addEventListener('click', () => ScreenManager.showMenu());

        // Botón reiniciar desde Game Over
        document.getElementById('btn-restart-game')?.addEventListener('click', () => {
            document.getElementById('gameover-overlay')?.classList.add('hidden');
            this.startGame(this.playerCountryId, this.scenario, this.era);
        });

        document.getElementById('btn-to-menu-gameover')?.addEventListener('click', () => {
            document.getElementById('gameover-overlay')?.classList.add('hidden');
            ScreenManager.showMenu();
        });

        // Controles de cámara
        document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
            this.mapRenderer?.adjustZoom(1.25, this.mapRenderer.logW / 2, this.mapRenderer.logH / 2);
        });
        document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
            this.mapRenderer?.adjustZoom(0.8, this.mapRenderer.logW / 2, this.mapRenderer.logH / 2);
        });
        document.getElementById('btn-reset-view')?.addEventListener('click', () => {
            this.mapRenderer?.resetCamera();
        });

        // Reclutamiento — actualizar costo en tiempo real
        this.el.recruitAmount?.addEventListener('input', () => {
            const val = parseInt(this.el.recruitAmount.value) || 1;
            if (this.el.recruitCostDisplay) {
                this.el.recruitCostDisplay.textContent = this.economySystem.getRecruitCost(val);
            }
        });

        this.el.btnRecruit?.addEventListener('click', () => this._handleRecruit());
        this.el.btnAttackMode?.addEventListener('click', () => this._toggleActionMode('attack'));
        this.el.btnMoveMode?.addEventListener('click', () => this._toggleActionMode('move'));

        // Botones diplomáticos
        this.el.btnDiploGift?.addEventListener('click', () => this._handleDiploGift());
        this.el.btnDiploInsult?.addEventListener('click', () => this._handleDiploInsult());
        this.el.btnDiploAlliance?.addEventListener('click', () => this._handleDiploAlliance());
    }

    // ══════════════════════════════════════════════════════════════════════════
    // INICIALIZACIÓN DE PARTIDA
    // ══════════════════════════════════════════════════════════════════════════

    /**
     * Inicia una nueva partida con la configuración dada.
     * @param {string} playerCountryId - ID del país elegido por el jugador
     * @param {string} scenario        - 'earth' | 'moon' | 'mars'
     * @param {string} era             - 'ancient' | 'imperial' | 'modern'
     */
    startGame(playerCountryId, scenario = 'earth', era = 'imperial') {
        this.playerCountryId = playerCountryId;
        this.scenario        = scenario;
        this.era             = era;
        this.turn            = 1;
        this.actionMode      = 'none';
        this.selectedTerritory = null;
        this.sourceTerritory   = null;
        this.gameStarted     = true;

        // Generar el mapa
        const canvas = document.getElementById('map-canvas');
        const mapManager = new MapManager(
            canvas.parentElement.clientWidth,
            canvas.parentElement.clientHeight,
            scenario,
            era
        );

        const { territories, countries } = mapManager.generateMap();
        this.territories = territories;
        this.countries   = countries;

        // Asegurarse de que el país del jugador está marcado como no-AI
        if (this.countries[playerCountryId]) {
            this.countries[playerCountryId].isAI = false;
            // Dar al jugador un tesoro inicial mayor
            this.countries[playerCountryId].treasury = 200;
        }

        // Crear renderer del mapa
        this.mapRenderer = new MapRenderer(canvas, territories, mapManager.oceanCells, countries, scenario);

        // Crear IA
        this.ai = new BasicAI(
            this.territories,
            this.countries,
            this.combatSystem,
            this.economySystem,
            this.diplomacySystem,
            (msg, cls) => this._addLog(msg, cls)
        );

        // Crear tutorial
        this.tutorial = new TutorialManager(() => {
            // Callback vacío: el tutorial solo se muestra, no bloquea nada
        });

        // Configurar canvas interactivo
        this._bindCanvasEvents(canvas);

        // Actualizar indicador de era
        const eraLabels = { earth: 'Tierra', moon: 'Selenita', mars: 'Marciana' };
        const eraYears  = { ancient: '· Año 0', imperial: '· Año 1800', modern: '· Año 2000' };
        if (this.el.eraLabel) this.el.eraLabel.textContent = eraLabels[scenario] || 'Era';
        if (this.el.eraYear)  this.el.eraYear.textContent  = eraYears[era] || '';

        this._clearLog();
        this._addLog('¡Campaña iniciada! El mundo te aguarda, Solemne.', 'system-message');

        this._updateSidebar();
        this._updateRanking();
        this.mapRenderer.draw();

        // Mostrar tutorial
        this.tutorial.start();
    }

    // ══════════════════════════════════════════════════════════════════════════
    // EVENTOS DEL CANVAS
    // ══════════════════════════════════════════════════════════════════════════

    _bindCanvasEvents(canvas) {
        let isDragging = false;
        let lastX, lastY;

        canvas.addEventListener('mousedown', (e) => {
            isDragging = false;
            lastX = e.clientX;
            lastY = e.clientY;
        });

        canvas.addEventListener('mousemove', (e) => {
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;

            if (e.buttons === 1 && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
                isDragging = true;
                this.mapRenderer.panCamera(dx, dy);
                lastX = e.clientX;
                lastY = e.clientY;
            } else if (e.buttons === 0) {
                this.mapRenderer.updateHover(e.clientX, e.clientY);
                // Redibujar vectores de acción si hay modo activo
                if (this.actionMode !== 'none') {
                    this.mapRenderer.draw();
                }
            }
        });

        canvas.addEventListener('mouseup', (e) => {
            if (!isDragging) {
                this._handleMapClick(e.clientX, e.clientY);
            }
        });

        canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.12 : 0.9;
            this.mapRenderer.adjustZoom(factor, e.clientX, e.clientY);
        }, { passive: false });

        canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this._cancelActionMode();
        });
    }

    _handleMapClick(cx, cy) {
        const clicked = this.mapRenderer.selectAt(cx, cy);
        if (!clicked) {
            this.selectedTerritory = null;
            this._cancelActionMode();
            this._updateTerritoryPanel(null);
            return;
        }

        // ── Modo Ataque ──────────────────────────────────────────────────────
        if (this.actionMode === 'attack' && this.sourceTerritory) {
            if (
                clicked.id !== this.sourceTerritory.id &&
                this.sourceTerritory.isNeighborOf(clicked.id) &&
                clicked.ownerId !== this.playerCountryId
            ) {
                this._executePlayerAttack(this.sourceTerritory, clicked);
                this._cancelActionMode();
                return;
            } else {
                this._cancelActionMode();
            }
        }

        // ── Modo Movimiento ──────────────────────────────────────────────────
        if (this.actionMode === 'move' && this.sourceTerritory) {
            if (
                clicked.id !== this.sourceTerritory.id &&
                this.sourceTerritory.isNeighborOf(clicked.id) &&
                clicked.ownerId === this.playerCountryId
            ) {
                this._executePlayerMove(this.sourceTerritory, clicked);
                this._cancelActionMode();
                return;
            } else {
                this._cancelActionMode();
            }
        }

        // ── Selección Normal ──────────────────────────────────────────────────
        this.selectedTerritory = clicked;
        this.mapRenderer.selectedTerritory = clicked;
        this._updateTerritoryPanel(clicked);
        this.mapRenderer.draw();
    }

    // ══════════════════════════════════════════════════════════════════════════
    // ACCIONES DEL JUGADOR
    // ══════════════════════════════════════════════════════════════════════════

    _toggleActionMode(mode) {
        if (!this.selectedTerritory || this.selectedTerritory.ownerId !== this.playerCountryId) {
            this._addLog('Selecciona primero un territorio propio.', 'system-message');
            return;
        }

        if (this.actionMode === mode) {
            this._cancelActionMode();
            return;
        }

        this.actionMode      = mode;
        this.sourceTerritory = this.selectedTerritory;
        this.mapRenderer.actionMode = mode;

        if (this.el.modeIndicator) this.el.modeIndicator.classList.remove('hidden');

        if (mode === 'attack') {
            if (this.el.modeLabel) this.el.modeLabel.textContent = 'MODO OFENSIVO ACTIVO';
            if (this.el.modeHint)  this.el.modeHint.textContent  = 'Clic en un territorio vecino hostil para invadir · Clic derecho para cancelar';
            if (this.el.actionInstruction) {
                this.el.actionInstruction.textContent = '⚔ Haz clic en un territorio enemigo adyacente para iniciar el combate.';
                this.el.actionInstruction.classList.remove('hidden');
            }
            this.el.btnAttackMode?.classList.add('active-mode');
        } else {
            if (this.el.modeLabel) this.el.modeLabel.textContent = 'MOVILIZACIÓN ACTIVA';
            if (this.el.modeHint)  this.el.modeHint.textContent  = 'Clic en un territorio aliado adyacente para mover tropas · Clic derecho para cancelar';
            if (this.el.modeIndicator) {
                this.el.modeIndicator.style.borderColor = '#10b981';
                this.el.modeIndicator.style.background  = 'rgba(16,185,129,0.12)';
                if (this.el.modeLabel) this.el.modeLabel.style.color = '#10b981';
            }
            if (this.el.actionInstruction) {
                this.el.actionInstruction.textContent = '→ Haz clic en un territorio propio adyacente para mover la mitad de tus tropas.';
                this.el.actionInstruction.classList.remove('hidden');
            }
            this.el.btnMoveMode?.classList.add('active-mode');
        }
    }

    _cancelActionMode() {
        this.actionMode      = 'none';
        this.sourceTerritory = null;
        if (this.mapRenderer) this.mapRenderer.actionMode = 'none';

        if (this.el.modeIndicator) {
            this.el.modeIndicator.classList.add('hidden');
            this.el.modeIndicator.style.borderColor = '';
            this.el.modeIndicator.style.background  = '';
            if (this.el.modeLabel) this.el.modeLabel.style.color = '';
        }
        if (this.el.actionInstruction) this.el.actionInstruction.classList.add('hidden');
        this.el.btnAttackMode?.classList.remove('active-mode');
        this.el.btnMoveMode?.classList.remove('active-mode');

        this.mapRenderer?.draw();
    }

    _executePlayerAttack(source, target) {
        if (source.units <= 1) {
            this._addLog('Necesitas al menos 2 tropas para atacar.', 'system-message');
            return;
        }

        // Reproducir sonido de combate (disparos y explosión procedimental)
        gSoundSystem.playSFXCombat();

        const result = this.combatSystem.resolveCombat(source, target);
        source.modifyUnits(-result.attackerLosses);
        target.modifyUnits(-result.defenderLosses);

        const player = this.countries[this.playerCountryId];

        if (result.attackerWins) {
            const prevOwner = target.ownerId;
            const survivors = Math.max(1, source.units - 1);

            target.setOwner(this.playerCountryId);
            target.units = source.units;
            source.units = survivors;

            player.increaseBelligerence(8);

            // Sonido de conquista triunfal diferido para permitir que suenen las explosiones antes
            setTimeout(() => {
                gSoundSystem.playSFXConquest();
            }, 450);

            // Penalizar relación diplomática con el territorio conquistado
            if (prevOwner !== 'NEUTRAL' && this.countries[prevOwner]) {
                player.modifyRelation(prevOwner, -15);
                this.countries[prevOwner].modifyRelation(this.playerCountryId, -15);
            }

            this._addLog(result.message, 'victory-msg');
            this._checkVictory();
        } else {
            this._addLog(result.message, 'defeat-msg');
        }

        this._updateSidebar();
        this._updateRanking();
        this.mapRenderer.draw();
    }

    _executePlayerMove(source, target) {
        const toMove = Math.floor(source.units / 2);
        if (toMove < 1) {
            this._addLog('No tienes suficientes tropas para mover.', 'system-message');
            return;
        }

        // Reproducir efecto acústico de movilización
        gSoundSystem.playSFXMobilization();

        source.modifyUnits(-toMove);
        target.modifyUnits(toMove);

        this._addLog(`→ ${toMove} tropas movidas de ${source.name} a ${target.name}.`, 'move-msg');
        this._updateSidebar();
        this._updateTerritoryPanel(this.selectedTerritory);
        this.mapRenderer.draw();
    }

    _handleRecruit() {
        if (!this.selectedTerritory || this.selectedTerritory.ownerId !== this.playerCountryId) return;

        const amount  = parseInt(this.el.recruitAmount?.value) || 1;
        const player  = this.countries[this.playerCountryId];
        const result  = this.economySystem.recruit(player, this.selectedTerritory, amount);

        this._addLog(result.message, result.success ? 'system-message' : 'defeat-msg');

        if (result.success) {
            this._updateSidebar();
            this._updateTerritoryPanel(this.selectedTerritory);
            this.mapRenderer.draw();
        }
    }

    // ══════════════════════════════════════════════════════════════════════════
    // DIPLOMACIA (JUGADOR)
    // ══════════════════════════════════════════════════════════════════════════

    _handleDiploGift() {
        const target = this._getDiplomacyTarget();
        if (!target) return;

        const player = this.countries[this.playerCountryId];
        const result = this.diplomacySystem.sendGift(player, target);
        this._addLog(result.message, result.success ? 'diplo-msg' : 'defeat-msg');
        this._updateSidebar();
        this._updateDiplomacyPanel(this.selectedTerritory);
    }

    _handleDiploInsult() {
        const target = this._getDiplomacyTarget();
        if (!target) return;

        const player = this.countries[this.playerCountryId];
        const result = this.diplomacySystem.sendInsult(player, target);
        this._addLog(result.message, 'diplo-msg');
        this._updateDiplomacyPanel(this.selectedTerritory);
    }

    _handleDiploAlliance() {
        const target = this._getDiplomacyTarget();
        if (!target) return;

        const player = this.countries[this.playerCountryId];
        const result = this.diplomacySystem.proposeAlliance(player, target);
        this._addLog(result.message, result.success ? 'diplo-msg' : 'defeat-msg');
        this._updateDiplomacyPanel(this.selectedTerritory);
        this._updateRanking();
    }

    _getDiplomacyTarget() {
        if (!this.selectedTerritory) return null;
        const ownerId = this.selectedTerritory.ownerId;
        if (ownerId === this.playerCountryId || ownerId === 'NEUTRAL') return null;
        return this.countries[ownerId] || null;
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CICLO DE TURNOS
    // ══════════════════════════════════════════════════════════════════════════

    _endPlayerTurn() {
        const player = this.countries[this.playerCountryId];

        // Reproducir sonido telemétrico de fin de turno
        gSoundSystem.playSFXTurnEnd();

        // 1. Economía del jugador
        const income = this.economySystem.processTurnIncome(player, this.territories);
        this._addLog(`💰 Ingresos del turno: +${income} ¤. Tesoro: ${player.treasury} ¤.`, 'system-message');

        // 2. Efectos de beligerancia
        this.diplomacySystem.applyBelligerenceEffects(this.countries);

        // 3. Economía de todos los países IA
        Object.keys(this.countries).forEach(id => {
            if (id !== this.playerCountryId) {
                this.economySystem.processTurnIncome(this.countries[id], this.territories);
            }
        });

        // 4. Turno de la IA
        this.ai.runAITurns(this.playerCountryId);

        // 5. Avanzar turno
        this.turn++;
        this._cancelActionMode();

        // 6. Actualizar UI
        this._updateSidebar();
        this._updateRanking();
        if (this.selectedTerritory) this._updateTerritoryPanel(this.selectedTerritory);
        this.mapRenderer.draw();

        // 7. Verificar condiciones de fin de partida
        this._checkDefeat();
        this._checkVictory();
    }

    // ══════════════════════════════════════════════════════════════════════════
    // ACTUALIZACIÓN DE LA UI
    // ══════════════════════════════════════════════════════════════════════════

    _updateSidebar() {
        const player = this.countries[this.playerCountryId];
        if (!player) return;

        const owned  = this.territories.filter(t => t.ownerId === this.playerCountryId);
        const army   = owned.reduce((s, t) => s + t.units, 0);
        const income = this.economySystem.calculateIncome(player, this.territories);

        // Bandera (círculo de color)
        if (this.el.sidebarFlag) this.el.sidebarFlag.style.background = player.color;

        if (this.el.countryName) this.el.countryName.textContent  = player.name;
        if (this.el.turnInfo)    this.el.turnInfo.textContent      = `Turno ${this.turn} / ${this.maxTurns}`;
        if (this.el.treasury)    this.el.treasury.textContent      = `${player.treasury} ¤`;
        if (this.el.income)      this.el.income.textContent        = `+${income} ¤`;
        if (this.el.territories) this.el.territories.textContent   = owned.length;
        if (this.el.army)        this.el.army.textContent          = army;

        // Barra de reputación
        const repLabel = player.getReputationLabel();
        const repClass = player.getReputationClass();
        const repPct   = player.belligerence;

        if (this.el.repBar) {
            this.el.repBar.style.width = `${repPct}%`;
            this.el.repBar.style.background =
                repClass === 'pacifist'   ? '#10b981' :
                repClass === 'neutral'    ? '#6b7280' :
                repClass === 'aggressive' ? '#f59e0b' : '#ef4444';
        }

        if (this.el.repLabel) {
            this.el.repLabel.textContent  = repLabel;
            this.el.repLabel.className    = `rep-badge ${repClass}`;
        }
    }

    _updateTerritoryPanel(territory) {
        if (!territory) {
            this.el.noSelectionMsg?.classList.remove('hidden');
            this.el.territoryInfo?.classList.add('hidden');
            this.el.diplomacyEmpty?.classList.remove('hidden');
            this.el.diplomacyPanel?.classList.add('hidden');
            return;
        }

        this.el.noSelectionMsg?.classList.add('hidden');
        this.el.territoryInfo?.classList.remove('hidden');

        // Datos del territorio
        if (this.el.provFlag) this.el.provFlag.style.background =
            territory.ownerId !== 'NEUTRAL' && this.countries[territory.ownerId]
                ? this.countries[territory.ownerId].color
                : '#2d3748';

        if (this.el.provName)   this.el.provName.textContent   = territory.name;
        if (this.el.provOwner)  this.el.provOwner.textContent  =
            territory.ownerId === 'NEUTRAL' ? 'Territorio Neutral'
            : (this.countries[territory.ownerId]?.name || territory.ownerId);
        if (this.el.provUnits)  this.el.provUnits.textContent  = territory.units;
        if (this.el.provIncome) this.el.provIncome.textContent = `${territory.baseIncome + 1} ¤`;

        // Acciones: mostrar solo si es del jugador
        const isPlayerOwned = territory.ownerId === this.playerCountryId;
        if (isPlayerOwned) {
            this.el.provinceActions?.classList.remove('hidden');
        } else {
            this.el.provinceActions?.classList.add('hidden');
        }

        // Panel diplomático: mostrar solo si es territorio ajeno no neutral
        this._updateDiplomacyPanel(territory);
    }

    _updateDiplomacyPanel(territory) {
        const isOwn     = territory?.ownerId === this.playerCountryId;
        const isNeutral = territory?.ownerId === 'NEUTRAL';
        const noPanel   = !territory || isOwn || isNeutral;

        if (noPanel) {
            this.el.diplomacyEmpty?.classList.remove('hidden');
            this.el.diplomacyPanel?.classList.add('hidden');
            return;
        }

        this.el.diplomacyEmpty?.classList.add('hidden');
        this.el.diplomacyPanel?.classList.remove('hidden');

        const targetId  = territory.ownerId;
        const target    = this.countries[targetId];
        const player    = this.countries[this.playerCountryId];
        const relation  = player?.getRelation(targetId) ?? 0;
        const label     = this.diplomacySystem.getRelationLabel(relation);
        const color     = this.diplomacySystem.getRelationColor(relation);
        const barPct    = this.diplomacySystem.getRelationBarPercent(relation);

        if (this.el.diploFlag) this.el.diploFlag.style.background = target?.color || '#888';
        if (this.el.diploName) this.el.diploName.textContent = target?.name || targetId;
        if (this.el.diploRelBadge) {
            this.el.diploRelBadge.textContent = label;
            this.el.diploRelBadge.style.color = color;
        }
        if (this.el.diploScore) {
            this.el.diploScore.textContent = relation;
            this.el.diploScore.style.color = color;
        }
        if (this.el.diploBarFill) {
            this.el.diploBarFill.style.width      = `${barPct}%`;
            this.el.diploBarFill.style.background = color;
        }

        // Deshabilitar alianza si ya existe
        if (this.el.btnDiploAlliance) {
            const allied = player?.isAlliedWith(targetId);
            this.el.btnDiploAlliance.disabled    = allied;
            this.el.btnDiploAlliance.textContent = allied
                ? '🤝 Alianza Activa'
                : '🤝 Proponer Alianza';
        }
    }

    _updateRanking() {
        if (!this.el.rankingList) return;

        const playerAllies = this.countries[this.playerCountryId]?.alliances || [];

        const ranked = Object.values(this.countries).map(c => ({
            country:   c,
            owned:     this.territories.filter(t => t.ownerId === c.id).length,
            isPlayer:  c.id === this.playerCountryId,
            isAlly:    playerAllies.includes(c.id),
        })).sort((a, b) => b.owned - a.owned);

        this.el.rankingList.innerHTML = '';
        ranked.forEach((item, i) => {
            const el   = document.createElement('div');
            el.className = 'ranking-item';

            const nameClass = item.isPlayer ? 'ranking-name is-player' : (item.isAlly ? 'ranking-name has-ally' : 'ranking-name');

            el.innerHTML = `
                <span class="ranking-rank">${i + 1}.</span>
                <span class="ranking-flag" style="background:${item.country.color}"></span>
                <span class="${nameClass}">${item.country.name}</span>
                <span class="ranking-score">${item.owned} prov.</span>
            `;
            this.el.rankingList.appendChild(el);
        });
    }

    _addLog(message, cssClass = '') {
        if (!this.el.combatLog) return;
        const p = document.createElement('p');
        if (cssClass) p.className = cssClass;
        p.textContent = message;
        this.el.combatLog.appendChild(p);
        this.el.combatLog.scrollTop = this.el.combatLog.scrollHeight;
    }

    _clearLog() {
        if (this.el.combatLog) this.el.combatLog.innerHTML = '';
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CONDICIONES DE VICTORIA / DERROTA
    // ══════════════════════════════════════════════════════════════════════════

    _checkVictory() {
        const owned = this.territories.filter(t => t.ownerId === this.playerCountryId).length;
        const domination = owned / this.territories.length;

        if (domination >= 0.75 || this.turn > this.maxTurns) {
            this._showGameOver(
                domination >= 0.75 ? '👑 Victoria Total' : '📜 Fin de Era',
                domination >= 0.75
                    ? 'Has alcanzado la hegemonía mundial. Iron Doctrine impera sobre el mundo.'
                    : `La era ha concluido. Controlabas ${owned} territorios (${Math.round(domination * 100)}%).`
            );
        }
    }

    _checkDefeat() {
        const player = this.countries[this.playerCountryId];
        const owned  = this.territories.filter(t => t.ownerId === this.playerCountryId).length;

        if (owned === 0 || player?.isBankrupt() && owned <= 1) {
            this._showGameOver('⚔ Derrota Militar', 'Tu nación ha sido conquistada. La historia no perdona a los débiles.');
        }
    }

    _showGameOver(title, message) {
        if (this.el.gameoverTitle) this.el.gameoverTitle.textContent = title;
        if (this.el.gameoverMsg)   this.el.gameoverMsg.textContent   = message;

        const overlay = document.getElementById('gameover-overlay');
        if (overlay) {
            overlay.classList.remove('hidden');
            overlay.classList.add('active');
        }
    }
}
