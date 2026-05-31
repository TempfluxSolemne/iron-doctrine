/**
 * main.js — IRON DOCTRINE
 * 
 * Punto de entrada principal del juego.
 * Gestiona el flujo de pantallas (ScreenManager) y vincula la lógica
 * del menú principal, la selección de naciones y escenarios.
 * 
 * Arquitectura de pantallas:
 *   screen-main-menu      → Menú principal con las 3 opciones
 *   screen-nation-select  → Selección de nación y era (Campaña / Sandbox)
 *   screen-space-select   → Selección de escenario espacial
 *   screen-game           → Pantalla de juego
 */

// ── Gestor de Pantallas ───────────────────────────────────────────────────────

const ScreenManager = {
    screens: [
        'screen-main-menu',
        'screen-nation-select',
        'screen-space-select',
        'screen-game',
    ],

    show(screenId) {
        this.screens.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            if (id === screenId) {
                el.classList.remove('hidden');
                el.classList.add('active');
            } else {
                el.classList.add('hidden');
                el.classList.remove('active');
            }
        });
    },

    showMenu()   { this.show('screen-main-menu'); },
    showSelect() { this.show('screen-nation-select'); },
    showSpace()  { this.show('screen-space-select'); },
    showGame()   { this.show('screen-game'); },
};

// ── Estado del Menú ───────────────────────────────────────────────────────────

let menuState = {
    mode:              'sandbox',  // 'campaign' | 'sandbox' | 'space'
    selectedEra:       'imperial',
    selectedNationId:  null,
};

// ── Motor del Juego ───────────────────────────────────────────────────────────

let engine = null;

// ── Inicialización ────────────────────────────────────────────────────────────

window.addEventListener('DOMContentLoaded', () => {
    engine = new GameEngine();
    _bindMenuEvents();
    _bindAudioEvents();
    _populateNationGrid('imperial');
    ScreenManager.showMenu();
});

// ── Eventos de Audio ─────────────────────────────────────────────────────────

function _bindAudioEvents() {
    const menuVolMusic = document.getElementById('menu-vol-music');
    const menuVolSfx   = document.getElementById('menu-vol-sfx');
    const menuMuteMusic = document.getElementById('menu-btn-mute-music');
    const menuMuteSfx   = document.getElementById('menu-btn-mute-sfx');

    const gameVolMusic = document.getElementById('game-vol-music');
    const gameVolSfx   = document.getElementById('game-vol-sfx');
    const gameMuteMusic = document.getElementById('game-btn-mute-music');
    const gameMuteSfx   = document.getElementById('game-btn-mute-sfx');

    const syncUI = () => {
        if (menuVolMusic) menuVolMusic.value = gSoundSystem.musicVolumeVal;
        if (gameVolMusic) gameVolMusic.value = gSoundSystem.musicVolumeVal;
        if (menuVolSfx)   menuVolSfx.value   = gSoundSystem.sfxVolumeVal;
        if (gameVolSfx)   gameVolSfx.value   = gSoundSystem.sfxVolumeVal;

        if (menuMuteMusic) {
            menuMuteMusic.textContent = gSoundSystem.musicMuted ? '🔇' : '🔊';
            menuMuteMusic.classList.toggle('muted-active', gSoundSystem.musicMuted);
        }
        if (gameMuteMusic) {
            gameMuteMusic.textContent = gSoundSystem.musicMuted ? '🔇' : '🔊';
            gameMuteMusic.classList.toggle('muted-active', gSoundSystem.musicMuted);
        }

        if (menuMuteSfx) {
            menuMuteSfx.textContent = gSoundSystem.sfxMuted ? '🔇' : '🔊';
            menuMuteSfx.classList.toggle('muted-active', gSoundSystem.sfxMuted);
        }
        if (gameMuteSfx) {
            gameMuteSfx.textContent = gSoundSystem.sfxMuted ? '🔇' : '🔊';
            gameMuteSfx.classList.toggle('muted-active', gSoundSystem.sfxMuted);
        }
    };

    // Sincronizar UI al cargar
    syncUI();

    // Manejadores de Música
    const handleMusicVol = (val) => {
        gSoundSystem.setMusicVolume(val);
        if (menuVolMusic) menuVolMusic.value = val;
        if (gameVolMusic) gameVolMusic.value = val;
    };
    menuVolMusic?.addEventListener('input', (e) => handleMusicVol(parseFloat(e.target.value)));
    gameVolMusic?.addEventListener('input', (e) => handleMusicVol(parseFloat(e.target.value)));

    const handleMusicMute = () => {
        gSoundSystem.toggleMusicMute();
        syncUI();
    };
    menuMuteMusic?.addEventListener('click', handleMusicMute);
    gameMuteMusic?.addEventListener('click', handleMusicMute);

    // Manejadores de SFX
    const handleSfxVol = (val) => {
        gSoundSystem.setSFXVolume(val);
        if (menuVolSfx) menuVolSfx.value = val;
        if (gameVolSfx) gameVolSfx.value = val;
    };
    menuVolSfx?.addEventListener('input', (e) => handleSfxVol(parseFloat(e.target.value)));
    gameVolSfx?.addEventListener('input', (e) => handleSfxVol(parseFloat(e.target.value)));

    const handleSfxMute = () => {
        gSoundSystem.toggleSFXMute();
        syncUI();
    };
    menuMuteSfx?.addEventListener('click', handleSfxMute);
    gameMuteSfx?.addEventListener('click', handleSfxMute);
}

// ══════════════════════════════════════════════════════════════════════════════
// EVENTOS DEL MENÚ
// ══════════════════════════════════════════════════════════════════════════════

function _bindMenuEvents() {

    // ── Botones del Menú Principal ────────────────────────────────────────────
    document.getElementById('btn-menu-campaign')?.addEventListener('click', () => {
        menuState.mode = 'campaign';
        document.getElementById('select-screen-title').textContent = 'Campaña — Seleccione su Nación';
        document.getElementById('era-selector-block').style.display = 'none';
        menuState.selectedEra = 'imperial';
        _populateNationGrid('imperial');
        ScreenManager.showSelect();
    });

    document.getElementById('btn-menu-sandbox')?.addEventListener('click', () => {
        menuState.mode = 'sandbox';
        document.getElementById('select-screen-title').textContent = 'Sandbox — Seleccione su Nación';
        document.getElementById('era-selector-block').style.display = '';
        _populateNationGrid(menuState.selectedEra);
        ScreenManager.showSelect();
    });

    document.getElementById('btn-menu-space')?.addEventListener('click', () => {
        menuState.mode = 'space';
        ScreenManager.showSpace();
    });

    // ── Botones de Volver ─────────────────────────────────────────────────────
    document.getElementById('btn-back-from-select')?.addEventListener('click', ScreenManager.showMenu.bind(ScreenManager));
    document.getElementById('btn-back-from-space')?.addEventListener('click', ScreenManager.showMenu.bind(ScreenManager));

    // ── Pestañas de Era ───────────────────────────────────────────────────────
    document.querySelectorAll('.era-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.era-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            menuState.selectedEra = tab.dataset.era;
            menuState.selectedNationId = null;
            _populateNationGrid(menuState.selectedEra);
        });
    });

    // ── Botón Iniciar Partida ─────────────────────────────────────────────────
    document.getElementById('btn-start-game')?.addEventListener('click', () => {
        if (!menuState.selectedNationId) return;
        ScreenManager.showGame();
        engine.startGame(menuState.selectedNationId, 'earth', menuState.selectedEra);
    });

    // ── Escenarios Espaciales ─────────────────────────────────────────────────
    document.getElementById('btn-space-moon')?.addEventListener('click', () => {
        _launchSpaceGame('moon');
    });

    document.getElementById('btn-space-mars')?.addEventListener('click', () => {
        _launchSpaceGame('mars');
    });
}

// ══════════════════════════════════════════════════════════════════════════════
// GRILLA DE SELECCIÓN DE NACIÓN
// ══════════════════════════════════════════════════════════════════════════════

function _populateNationGrid(era) {
    const grid = document.getElementById('country-select-grid');
    if (!grid) return;

    grid.innerHTML = '';
    menuState.selectedNationId = null;
    _updateStartButton();

    NATIONS_DATA.filter(n => n.scenario === 'earth').forEach(nation => {
        const name = nation.names[era] || nation.names.imperial;

        const card = document.createElement('div');
        card.className = 'nation-card';
        card.dataset.id = nation.id;

        card.innerHTML = `
            <div class="card-flag-dot" style="background:${nation.color}"></div>
            <div class="card-nation-info">
                <div class="card-nation-name">${name}</div>
                <div class="card-nation-details">${nation.id} · Era: ${_eraDisplayName(era)}</div>
            </div>
        `;

        card.addEventListener('click', () => {
            document.querySelectorAll('.nation-card').forEach(c => c.classList.remove('selected'));
            card.classList.add('selected');
            menuState.selectedNationId = nation.id;
            _updateNationPreview(nation, era);
            _updateStartButton();
        });

        grid.appendChild(card);
    });
}

function _updateNationPreview(nation, era) {
    const preview   = document.getElementById('selected-nation-preview');
    const flagEl    = document.getElementById('preview-flag');
    const nameEl    = document.getElementById('preview-name');
    const statsEl   = document.getElementById('preview-stats');

    if (!preview) return;

    preview.classList.remove('hidden');

    if (flagEl) {
        flagEl.style.background = nation.color;
        flagEl.style.display    = 'inline-block';
        flagEl.style.width      = '16px';
        flagEl.style.height     = '16px';
        flagEl.style.borderRadius = '50%';
    }

    const name = nation.names[era] || nation.names.imperial;
    if (nameEl)  nameEl.textContent  = name;
    if (statsEl) statsEl.textContent = `${nation.id} · ${_eraDisplayName(era)} · Tesoro inicial: 200 ¤`;
}

function _updateStartButton() {
    const btn = document.getElementById('btn-start-game');
    if (btn) btn.disabled = !menuState.selectedNationId;
}

function _eraDisplayName(era) {
    return { ancient: 'Era Antigua', imperial: 'Era Imperial', modern: 'Era Moderna' }[era] || era;
}

// ══════════════════════════════════════════════════════════════════════════════
// LANZAMIENTO DE ESCENARIOS ESPACIALES
// ══════════════════════════════════════════════════════════════════════════════

function _launchSpaceGame(scenario) {
    // En escenarios espaciales el jugador comanda Rusia (primera potencia de la lista)
    ScreenManager.showGame();
    engine.startGame('RUS', scenario, 'modern');
}
