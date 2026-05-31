# Libro de Doctrina: IRON DOCTRINE (Doctrina de Hierro)

Este documento constituye la memoria estratégica, referencia arquitectónica y núcleo organizativo central de **IRON DOCTRINE**. Registra las decisiones de diseño confirmadas por **Solemne** para guiar a la inteligencia estratégica **MIMIR** en el desarrollo continuo del proyecto.

---

## 1. Ficha Técnica y Reglas Fundamentales

*   **Nombre Oficial del Proyecto:** IRON DOCTRINE (Doctrina de Hierro).
*   **Diseño de Inteligencia (MIMIR):** Actúa como el desarrollador y estratega de software principal.
*   **Líder del Proyecto:** Solemne.
*   **Premisa Tecnológica:** 
    *   Código modular, limpio y estrictamente documentado en español formal.
    *   Sin dependencias externas ni compiladores; ejecución directa en el navegador mediante el protocolo `file://` en [index.html](file:///C:/Users/tomas/.gemini/antigravity/scratch/geopolitical-strategy-game/index.html) para máxima portabilidad y simplicidad.
    *   Uso optimizado de HTML5 Canvas para el renderizado interactivo del mapa táctico 2D.
*   **Restricciones de Desarrollo:**
    *   **NO** agregar modo multijugador (juego enfocado puramente en campaña local contra Inteligencia Artificial).
    *   **NO** agregar gráficos avanzados tridimensionales (mantener estética vectorizada 2D de alta resolución).
    *   Priorizar la estabilidad y el rendimiento en el bucle de turnos.

---

## 2. Lore, Eras Históricas y Escenarios

El universo de **IRON DOCTRINE** abarca la geografía histórica de la Tierra y se extiende hacia la colonización espacial en escenarios especiales.

### A. Eras Históricas Terrestres (Tierra)
El juego se divide en tres épocas seleccionables en el modo Sandbox o jugables cronológicamente desde el año 0 en el modo Campaña. La selección de la era altera dinámicamente los nombres de las 16 naciones y la nomenclatura de sus provincias:

1.  **Era Antigua (Año 0):** Enfoque en imperios clásicos y estados primitivos (ej. Dinastía Han, Imperio Romano, Principado de Moscú).
2.  **Era Imperial (1800):** Centrada en imperios coloniales y la revolución industrial (ej. Imperio Ruso, Raj Británico, Imperio Alemán, Imperio Francés).
3.  **Era Moderna (2000):** Escenario geopolítico moderno con naciones unificadas y repúblicas (ej. Federación Rusa, República de la India, República Federal de Alemania).

### B. Escenarios Especiales de Colonización Espacial
Modos de juego separados con mapas personalizados y mecánicas particulares:
1.  **Luna (La Luna):** Mapa circular en escala de grises con cráteres. Las superpotencias humanas (Rusia, EE.UU., Reino Unido, Francia, China) ocupan cúpulas de aterrizaje periféricas. Facciones nativas de lunares (defensa activa y ofensiva limitada) controlan el centro.
2.  **Marte (Marte):** Mapa en tonos rojizos y anaranjados. Colonización de domos y desiertos. Rusia, EE.UU., Reino Unido, Francia y China se expanden y compiten contra facciones organizadas de nativos marcianos que se reclutan y atacan dinámicamente.

---

## 3. Estructura Geográfica del Mundo (Mapa)

*   **Tierra:** Representación simplificada y reconocible de la geografía terrestre real mediante una grilla distorsionada de $16 \times 10$ celdas.
*   **Fronteras:** Provincias basadas en divisiones geográficas reales (ej. *Amazonas, Siberia, Sáhara, Pampa, Andes, Himalaya*) para garantizar la coherencia visual e histórica a través de las eras.
*   **Rutas Marítimas Tácticas:** Conexiones virtuales específicas indicadas en el mapa que permiten la invasión o el traslado de tropas a través de océanos (ej. Canal de la Mancha, Cruce Atlántico, Mar de Japón).
*   **Naciones Iniciales (16):**
    *   Imperio Ruso, Raj Británico, Canadá, Reino Unido, Dinastía China, Brasil (~25% menos de territorio respecto al real), Cono Sur Unificado, Imperio Alemán, Imperio Francés, Mali, Imperio Otomano (máxima expansión), Tailandia, Japón, Gran Colombia (con Caribe y Antillas), México (unificado con Centroamérica), Confederación Kazaja (controlando territorios terminados en "-istán").

---

## 4. Lógica de Juego y Sistemas

### A. Economía y Finanzas
*   **Costo de Reclutamiento:** 10 de oro por unidad militar.
*   **Mantenimiento:** 1 de oro por turno por unidad activa.
*   **Recaudación Provincial:** Cada territorio controlado genera ingresos fiscales basados en su riqueza (4 a 7 de oro base).
*   **Bancarrota:** Si la tesorería cae por debajo de 0, el sistema disuelve automáticamente el 30% del ejército nacional para estabilizar los costos, otorgando un reembolso parcial por unidad desmantelada.

### B. Combate Probabilístico y Movilidad
*   **Fuerza de Ataque:** Seleccionada por el usuario (enviando tropas desde una provincia origen, dejando siempre al menos 1 unidad de defensa).
*   **Resolución:** Batalla resuelta por rondas rápidas de simulación matemática. El atacante tiene un $40\%$ de impacto; el defensor cuenta con un $50\%$ (ventaja por fortificación defensiva).
*   **Invasión Manual:** Acción militar para capturar provincias enemigas o neutrales adyacentes.
*   **Movilización Amistosa:** Acción logística para transferir unidades entre territorios fronterizos pertenecientes a la misma soberanía nacional sin entrar en combate.

### C. Diplomacia e Infamia
*   **Relación Bilateral:** Valor de $-100$ (guerra total) a $+100$ (alianza firme) registrado entre todos los países.
    *   *Regalos Diplomáticos:* Permite gastar oro para mejorar la relación con un vecino peligroso.
    *   *Insultos:* Permite deteriorar las relaciones para justificar ofensivas.
*   **Alianzas:** Pactos de no agresión y visibilidad de mapa si la relación supera $+80$.
*   **Reputación Internacional (Beligerancia):**
    *   Cada invasión o conquista aumenta la beligerancia del país.
    *   Una beligerancia alta causa un deterioro pasivo de las relaciones diplomáticas con el resto de naciones en cada turno.
    *   Las naciones de la IA formarán coaliciones defensivas contra jugadores con beligerancia desmedida.

### D. Interfaz de Usuario y Tutorial
*   **Menú Principal:** Ofrece el acceso diferenciado al modo Campaña (Año 0 indefinido), Sandbox (selección de era y nación) y Escenarios Espaciales.
*   **Tutorial:** Guía interactiva sugerida automáticamente en la primera partida con opción de omitirse libremente mediante un botón.
*   **Registro de Campaña:** Bitácora en pantalla que narra los acontecimientos geopolíticos y militares a nivel global en cada turno.
