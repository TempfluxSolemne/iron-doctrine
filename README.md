# IRON DOCTRINE — Doctrina de Hierro

**IRON DOCTRINE** es un videojuego de estrategia geopolítica en 2D inspirado en mecánicas clásicas de expansión territorial, economía, diplomacia y campañas militares. El motor del juego está diseñado para ser ligero, modular y ejecutarse directamente en el navegador del usuario final sin dependencias complejas de compilación ni servidores de desarrollo.

---

## 🛠️ Arquitectura y Principios de Diseño

El proyecto sigue una filosofía de **desarrollo modular en JavaScript puro (Vanilla JS)** bajo el estándar de carga secuencial en el navegador. Esto permite compatibilidad instantánea bajo el protocolo `file://` al abrir directamente el archivo `index.html`.

### Reglas Clave:
*   **Sin Compiladores / Bundlers:** Evitamos dependencias como Webpack, Vite o NPM para la ejecución básica, facilitando la portabilidad absoluta del código.
*   **HTML5 Canvas:** Renderizado dinámico y eficiente del mapa de juego mediante vectores bidimensionales.
*   **Web Audio API Procedimental:** Los efectos de sonido y la música de fondo son sintetizados en tiempo real mediante código matemático (osciladores, nodos de ganancia y filtros). Esto evita la necesidad de cargar archivos de audio (`.mp3` o `.wav`) que serían bloqueados por políticas de CORS en navegadores al ejecutarse localmente (`file://`).

---

## 📂 Estructura del Directorio

```text
geopolitical-strategy-game/
│
├── index.html              # Entrada principal del juego y estructura DOM.
├── style.css               # Hoja de estilos premium (tema táctico oscuro, transiciones).
├── libro_de_doctrina.md    # Registro persistente de directrices tácticas y mecánicas.
├── .gitignore              # Reglas de exclusión para control de versiones en Git.
│
├── assets/                 # Recursos visuales estáticos.
│   └── menu_background.png # Fondo artístico del menú principal generado procedimentalmente.
│
└── src/                    # Lógica interna y código de soporte.
    ├── main.js             # Gestor de pantallas (ScreenManager) y enlace de eventos del menú.
    │
    ├── models/             # Clases de datos fundamentales.
    │   ├── Country.js      # Representa un país soberano (tesoro, reputación, relaciones).
    │   └── Territory.js    # Representa una provincia o territorio lógico del mapa.
    │
    ├── ai/                 # Inteligencia Artificial estratégica.
    │   └── BasicAI.js      # Lógica de toma de decisiones de las naciones controladas por la máquina.
    │
    └── core/               # Motores y sistemas centrales de simulación.
        ├── GameEngine.js   # Coordinador central del juego (bucle de turnos, sincronización de la UI).
        ├── MapManager.js   # Diseña y genera las grillas de mapas (Tierra, Luna, Marte).
        ├── MapRenderer.js  # Renderizado y manipulación visual en el Canvas (cámara, zoom, hover).
        ├── CombatSystem.js # Resolutor matemático de batallas e invasiones.
        ├── EconomySystem.js# Procesador de impuestos, costos de mantenimiento y reclutamiento.
        ├── DiplomacySystem.js# Gestiona pactos, reputación, regalos e insultos diplomáticos.
        ├── SoundSystem.js  # Sintetizador de audio procedimental (música ambiental, SFX).
        ├── TutorialManager.js# Administrador del flujo interactivo de aprendizaje en el juego.
        └── WorldMapData.js # Máscaras geográficas e información geopolítica inicial.
```

---

## 🔊 Sistema de Audio Táctico

El juego integra un motor de audio digital procedimental localizado en `src/core/SoundSystem.js`:
*   **Música de Fondo:** Drones de baja frecuencia generados con ondas senoidales y triangulares que simulan sintetizadores analógicos de tensión geopolítica, modulados muy lentamente mediante LFOs.
*   **Efectos (SFX):**
    *   *Hover & Click:* Pequeños clics y chirridos digitales suaves al interactuar con botones.
    *   *Finalizar Turno:* Secuencia militar telemétrica de tonos ascendentes.
    *   *Movilización:* Ráfagas moduladas de ruido de paso de banda que simulan marchas de regimientos.
    *   *Combate:* Una coreografía de cañonazos (ruido de paso bajo con decaimiento exponencial) y ráfagas de metralla.
    *   *Conquista:* Acordes mayores en viento metal sintetizados por ondas de sierra moduladas en frecuencia.

Los controles de volumen y silenciado de música y efectos están disponibles tanto en la parte inferior del menú principal como en la barra lateral del juego. Las preferencias se guardan de forma persistente a través del almacenamiento local del navegador (`localStorage`).

---

## 🎨 Fondo Temático del Menú Principal

El menú principal cuenta con un fondo artístico diseñado para reflejar la atmósfera de escala global e histórica de **IRON DOCTRINE**.
*   Consiste en un lienzo oscuro y sutil en tonos pizarra que esboza figuras históricas como Julio César, Napoleón Bonaparte y Otto von Bismarck rodeados por humo de batalla y artillería antigua.
*   Para no sobrecargar la interfaz de usuario ni obstaculizar la legibilidad de la navegación, se aplica un filtro de desenfoque (`blur(4px)`) y una opacidad reducida (`opacity: 0.22`) a nivel de CSS.

---

## 🚀 Cómo Ejecutar el Proyecto

1.  Clona el repositorio en tu máquina local:
    ```bash
    git clone <url-del-repositorio>
    ```
2.  Navega hasta la carpeta y haz doble clic en `index.html` para abrirlo directamente en Google Chrome, Mozilla Firefox o Microsoft Edge.
3.  **Nota sobre el Sonido:** Debido a políticas de reproducción automática (autoplay) de los navegadores, la música comenzará a reproducirse una vez que hagas clic en cualquier parte de la pantalla por primera vez.

---

## 🤝 Directrices para Colaboradores

Si deseas contribuir a **IRON DOCTRINE**, ten en cuenta las siguientes pautas organizativas:
1.  **Mantén la Modularidad:** No mezcles responsabilidades en las clases. Por ejemplo, la interfaz visual se actualiza en el `GameEngine`, mientras que la lógica de cálculo financiero corresponde al `EconomySystem`.
2.  **No añadas dependencias externas:** Si necesitas una nueva funcionalidad o visualización, impleméntala en JavaScript nativo o mediante Canvas.
3.  **Preserva la compatibilidad CORS:** Evita realizar peticiones `fetch()` locales para archivos de datos o recursos de audio; utiliza archivos JS cargados secuencialmente o síntesis procedimental.
4.  **Documentación formal:** Todos los comentarios de código y documentación oficial deben redactarse en español formal.
# iron-doctrine
