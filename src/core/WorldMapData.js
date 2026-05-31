/**
 * WorldMapData.js — IRON DOCTRINE
 * 
 * Define la máscara geográfica del mapa mundial y los datos de las 16 naciones.
 * La máscara indica qué celdas de la grilla son tierra (1) y cuáles son océano (0).
 * 
 * ¿Por qué una máscara en lugar de un generador procedimental?
 * Porque necesitamos que la geografía sea reconocible y consistente entre partidas.
 * La grilla es de 16 columnas × 10 filas = 160 celdas.
 * Esto genera un mapa con forma aproximada de los continentes terrestres.
 */

const WORLD_MAP_MASK = [
    // Col: 0  1  2  3  4  5  6  7  8  9  10 11 12 13 14 15
          [0, 0, 0, 0, 0, 0, 0, 0, 0, 0,  0, 0, 0, 0, 0, 0], // Fila 0 (Ártico)
          [0, 1, 1, 0, 0, 1, 1, 1, 1, 0,  0, 1, 1, 1, 0, 0], // Fila 1
          [0, 1, 1, 1, 0, 1, 1, 1, 1, 1,  1, 1, 1, 1, 1, 0], // Fila 2
          [0, 1, 1, 1, 1, 1, 1, 1, 1, 1,  1, 1, 1, 1, 1, 0], // Fila 3
          [0, 0, 1, 1, 1, 1, 1, 1, 1, 1,  1, 1, 1, 1, 0, 0], // Fila 4
          [0, 0, 1, 1, 1, 1, 1, 1, 1, 1,  1, 1, 1, 0, 0, 0], // Fila 5
          [0, 0, 0, 1, 1, 0, 1, 1, 1, 1,  0, 1, 0, 0, 0, 0], // Fila 6
          [0, 0, 0, 1, 1, 0, 0, 1, 1, 0,  0, 0, 0, 0, 0, 0], // Fila 7
          [0, 0, 0, 0, 1, 0, 0, 0, 0, 0,  0, 0, 0, 0, 0, 0], // Fila 8
          [0, 0, 0, 0, 0, 0, 0, 0, 0, 0,  0, 0, 0, 0, 0, 0], // Fila 9 (Antártico)
];

/**
 * Máscara especial para la Luna (mapa circular estilizado).
 * 1 = superficie selenita, 0 = espacio exterior.
 */
const MOON_MAP_MASK = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
    [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
    [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];

/**
 * Máscara para Marte (forma similar a la Luna pero con distribución diferente).
 */
const MARS_MAP_MASK = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
    [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
];

/**
 * Definición oficial de las 16 naciones de IRON DOCTRINE.
 * 
 * Cada nación tiene:
 * - id:          identificador único de 3 letras
 * - color:       color del territorio en el mapa (hexadecimal)
 * - names:       nombres para cada era histórica (ancient, imperial, modern)
 * - homeRegion:  región geográfica donde se ubica la capital inicialmente
 *                (columna, fila aproximada en la grilla de 16×10)
 * - scenario:    para naciones de escenarios especiales ('earth', 'space')
 */
const NATIONS_DATA = [
    {
        id: 'RUS',
        color: '#4a6fa5',
        names: { ancient: 'Principado de Moscú', imperial: 'Imperio Ruso',   modern: 'Federación Rusa' },
        homeCol: 9, homeRow: 2,
        scenario: 'earth'
    },
    {
        id: 'BRI',
        color: '#c0392b',
        names: { ancient: 'Britania Romana',    imperial: 'Raj Británico',   modern: 'Commonwealth Británico' },
        homeCol: 10, homeRow: 3,
        scenario: 'earth'
    },
    {
        id: 'CAN',
        color: '#922b21',
        names: { ancient: 'Tribus del Norte',   imperial: 'Canadá',          modern: 'Canadá' },
        homeCol: 2, homeRow: 2,
        scenario: 'earth'
    },
    {
        id: 'UK',
        color: '#1a5276',
        names: { ancient: 'Tribus Celtas',      imperial: 'Reino Unido',     modern: 'Reino Unido' },
        homeCol: 5, homeRow: 2,
        scenario: 'earth'
    },
    {
        id: 'CHN',
        color: '#cb4335',
        names: { ancient: 'Dinastía Zhou',      imperial: 'Dinastía Qing',   modern: 'República Popular China' },
        homeCol: 12, homeRow: 3,
        scenario: 'earth'
    },
    {
        id: 'BRA',
        color: '#1e8449',
        names: { ancient: 'Civilizaciones del Amazonas', imperial: 'Brasil', modern: 'Brasil' },
        homeCol: 3, homeRow: 6,
        scenario: 'earth'
    },
    {
        id: 'CSU',
        color: '#117a65',
        names: { ancient: 'Civilizaciones del Plata',   imperial: 'Cono Sur Unificado', modern: 'Unión del Cono Sur' },
        homeCol: 3, homeRow: 7,
        scenario: 'earth'
    },
    {
        id: 'DEU',
        color: '#7d6608',
        names: { ancient: 'Tribus Germánicas', imperial: 'Imperio Alemán',  modern: 'Alemania' },
        homeCol: 6, homeRow: 3,
        scenario: 'earth'
    },
    {
        id: 'FRA',
        color: '#1f618d',
        names: { ancient: 'Galia Romana',       imperial: 'Imperio Francés', modern: 'Francia' },
        homeCol: 6, homeRow: 4,
        scenario: 'earth'
    },
    {
        id: 'MAL',
        color: '#784212',
        names: { ancient: 'Imperio de Ghana',   imperial: 'Mali',            modern: 'Mali' },
        homeCol: 6, homeRow: 6,
        scenario: 'earth'
    },
    {
        id: 'OTO',
        color: '#6c3483',
        names: { ancient: 'Imperio Selécida',   imperial: 'Imperio Otomano', modern: 'Turquía' },
        homeCol: 8, homeRow: 4,
        scenario: 'earth'
    },
    {
        id: 'THA',
        color: '#117864',
        names: { ancient: 'Reino de Sukhothai', imperial: 'Tailandia',       modern: 'Tailandia' },
        homeCol: 12, homeRow: 5,
        scenario: 'earth'
    },
    {
        id: 'JPN',
        color: '#943126',
        names: { ancient: 'Yamato',             imperial: 'Japón Meiji',     modern: 'Japón' },
        homeCol: 14, homeRow: 3,
        scenario: 'earth'
    },
    {
        id: 'GCO',
        color: '#d4ac0d',
        names: { ancient: 'Civilizaciones Mayas', imperial: 'Gran Colombia', modern: 'Gran Colombia' },
        homeCol: 2, homeRow: 5,
        scenario: 'earth'
    },
    {
        id: 'MEX',
        color: '#28b463',
        names: { ancient: 'Aztecas',             imperial: 'México Unificado', modern: 'México-Centroamérica' },
        homeCol: 2, homeRow: 4,
        scenario: 'earth'
    },
    {
        id: 'KAZ',
        color: '#2e86c1',
        names: { ancient: 'Khazaria',            imperial: 'Confederación Kazaja', modern: 'Kazajistán Unificado' },
        homeCol: 9, homeRow: 3,
        scenario: 'earth'
    },
];

/**
 * Nombres de provincias geográficas distribuidas en la grilla.
 * Cada entrada corresponde a col:fila -> nombre geográfico.
 * Esto garantiza que las provincias tengan nombres reales aproximados.
 */
const GEOGRAPHIC_PROVINCE_NAMES = {
    // Canadá / Norteamérica Norte
    '1:1': 'Alaska', '2:1': 'Yukón', '3:1': 'Labrador',
    '1:2': 'Columbia Británica', '2:2': 'Prairies', '3:2': 'Quebec',
    // EEUU (neutral o GCO)
    '2:3': 'Gran Cuenca', '3:3': 'Mississippi', '3:4': 'Florida',
    // México / Centroamérica
    '2:4': 'México Central', '2:5': 'Yucatán',
    // Gran Colombia / Caribe
    '2:6': 'Caribe Occidental', '3:5': 'Colombia', '3:6': 'Venezuela',
    // Brasil / Cono Sur
    '3:7': 'Amazonas', '4:7': 'Nordeste Brasileño', '3:8': 'Pampa', '4:8': 'Patagonia',
    // Europa Occidental
    '5:2': 'Islas Británicas', '5:3': 'Países Bajos', '5:4': 'Península Ibérica',
    '6:2': 'Escandinavia', '6:3': 'Alemania Central', '6:4': 'Francia Interior',
    '6:5': 'Mediterráneo Occidental', '7:2': 'Polonia', '7:3': 'Balcanes',
    // África
    '6:6': 'Sáhara Occidental', '7:6': 'Sáhara Central', '8:6': 'Sáhara Oriental',
    '7:7': 'África Subsahariana', '8:7': 'África del Este', '7:8': 'África del Sur',
    // Oriente Medio / Turquía
    '7:4': 'Anatolia', '8:4': 'Levante', '8:5': 'Arabia',
    // Rusia / Europa del Este
    '8:2': 'Europa del Este', '8:3': 'Moscovia', '9:2': 'Siberia Occidental',
    '9:3': 'Kazajistán', '10:2': 'Siberia Central', '10:3': 'Uzbekistán',
    '11:2': 'Siberia Oriental', '11:3': 'Mongolia',
    // India / Raj Británico
    '9:4': 'Persia', '10:4': 'Afganistán', '10:5': 'India del Norte',
    '11:4': 'India del Sur', '11:5': 'Bengala',
    // Asia Oriental / China
    '11:3': 'Manchuria', '12:3': 'China del Norte', '12:4': 'China Central',
    '12:5': 'China del Sur', '13:3': 'Corea', '13:4': 'Yunnan',
    // Tailandia / Indochina
    '12:5': 'Indochina', '12:6': 'Malasia',
    // Japón
    '14:3': 'Honshū', '14:4': 'Kyūshū',
    // Predeterminado
    'default': 'Provincia'
};

/**
 * Obtiene el nombre geográfico de una celda dado su columna y fila.
 * Si no existe un nombre específico, genera uno basado en la posición.
 * @param {number} col
 * @param {number} row
 * @returns {string}
 */
function getProvinceName(col, row) {
    const key = `${col}:${row}`;
    return GEOGRAPHIC_PROVINCE_NAMES[key] || `Región ${col}-${row}`;
}
