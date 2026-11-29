import path from 'path';
import fs from 'fs';
import axios from 'axios';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { GoogleGenerativeAI } from '@google/generative-ai';

process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');
let puppeteer;
try {
    puppeteer = (await import('puppeteer')).default;
} catch (e) {
    console.warn('[Monitor Legal] Advertencia al importar puppeteer:', e.message);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;
const DB_FILE = path.join(__dirname, 'gacetas_db.json');
const PUBLIC_DB_FILE = path.join(__dirname, 'public', 'gacetas_db.json');

// Sectores estratégicos obligatorios para clasificación jurídica completa
export const SECTORES_ESTRATEGICOS = [
    'Petróleo e Hidrocarburos',
    'Minería',
    'Sector Eléctrico',
    'Ambiental / Ecosocialismo',
    'Tributario y Aduanero',
    'Financiero y Bancario',
    'Mercantil y Corporativo',
    'Laboral y Seguridad Industrial',
    'Infraestructura y Transporte',
    'Telecomunicaciones',
    'Constitucional / Administrativo'
];

export function cargarDB() {
    if (!fs.existsSync(DB_FILE)) return [];
    try {
        return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch (e) {
        console.error('Error al leer DB:', e.message);
        return [];
    }
}

export function guardarDB(registros) {
    const actuales = cargarDB();
    const mapa = new Map(actuales.map(item => [item.id, item]));
    registros.forEach(reg => {
        if (reg && reg.id) mapa.set(reg.id, reg);
    });
    const consolidado = Array.from(mapa.values()).sort((a, b) => {
        const numA = parseInt((a.numero || '0').replace(/\D/g, ''), 10);
        const numB = parseInt((b.numero || '0').replace(/\D/g, ''), 10);
        return numB - numA;
    });
    fs.writeFileSync(DB_FILE, JSON.stringify(consolidado, null, 2), 'utf8');
    if (fs.existsSync(path.join(__dirname, 'public'))) {
        fs.writeFileSync(PUBLIC_DB_FILE, JSON.stringify(consolidado, null, 2), 'utf8');
    }
}

// Descarga el PDF oficial de la Gaceta y extrae las primeras 4 páginas (Sumario completo)
export async function extraerTextoPDF(pdfUrl) {
    try {
        const response = await axios.get(pdfUrl, { 
            responseType: 'arraybuffer', 
            timeout: 25000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36'
            }
        });
        const parseFn = typeof pdfParse === 'function' ? pdfParse : pdfParse.default;
        const data = await parseFn(response.data, { max: 4 }); // Lee el sumario completo del PDF
        return data.text;
    } catch (err) {
        console.warn(`No se pudo descargar PDF ${pdfUrl}: ${err.message}`);
        return null;
    }
}

// Analiza el sumario completo de una Gaceta y extrae TODAS las normas relevantes de todos los ministerios
export async function procesarSumarioCompleto(numeroGaceta, fecha, textoSumarioPDF, pdfUrl) {
    // Resolver enlace seguro y rápido (Pandectas Digital para evitar caídas gubernamentales)
    const digitos = (numeroGaceta || '').replace(/\D/g, '');
    const safePdfUrl = digitos.length >= 3 
        ? `https://pandectasdigital.blogspot.com/search?q=${digitos}`
        : (pdfUrl && pdfUrl !== '#' && !pdfUrl.includes('imprentanacional.gob.ve') ? pdfUrl : 'https://pandectasdigital.blogspot.com/');

    if (!genAI) {
        // En caso de no tener API key configurada, generamos la ficha estructurada base
        return [{
            id: `${numeroGaceta.replace(/\s+/g, '-')}-D1`,
            numero: numeroGaceta,
            fecha: fecha || '2026-11-29',
            anio: '2026',
            pdfUrl: safePdfUrl,
            enteEmisor: "Asamblea Nacional / Ejecutivo Nacional",
            sector: "Constitucional / Administrativo",
            materia: "Constitucional / Administrativo",
            tipoNorma: "Resolución",
            riesgo: "Medio",
            objeto: textoSumarioPDF.slice(0, 180) + '...',
            sujetosObligados: "Sujetos bajo el ámbito de aplicación de la norma publicada.",
            accionRequerida: "Verificar texto íntegro publicado en la Gaceta Oficial correspondiente.",
            trazabilidad: "Disposición normativa 2026"
        }];
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

        const prompt = `
        Eres un sistema experto de inteligencia jurídica en Venezuela. Analiza el SUMARIO COMPLETO extraído del PDF de la ${numeroGaceta} (${fecha}).
        Extrae TODAS las Leyes, Reglamentos, Decretos, Providencias y Resoluciones relevantes publicadas en esta gaceta, prestando especial atención a los sectores: ${SECTORES_ESTRATEGICOS.join(', ')}.
        Ignora únicamente nombramientos de directores de línea o jubilaciones individuales.

        Devuelve ÚNICAMENTE un arreglo JSON válido (sin markdown) donde cada elemento represente una disposición normativa dentro de esa Gaceta:
        [
          {
            "enteEmisor": "Ej: Ministerio del Poder Popular de Petróleo / Ministerio de Energía Eléctrica / Asamblea Nacional / SENIAT / Ministerio de Ecosocialismo",
            "sector": "Uno de: ${SECTORES_ESTRATEGICOS.join(' | ')}",
            "tipoNorma": "Ley | Reglamento | Decreto | Providencia | Resolución | Sentencia",
            "riesgo": "Alto | Medio | Informativo",
            "objeto": "Explicación técnica precisa de qué regula, modifica o establece esta norma (máximo 2 líneas)",
            "sujetosObligados": "Empresas operadoras, contratistas, contribuyentes o sector afectado",
            "accionRequerida": "Obligaciones, plazos, tarifas, requisitos técnicos o efectos jurídicos",
            "trazabilidad": "Número de Decreto, Ley o Gaceta anterior que reforma, reglamenta o deroga (si aplica, sino 'Disposición autónoma 2026')"
          }
        ]

        Texto del sumario de la Gaceta:
        ${textoSumarioPDF.substring(0, 14000)}
        `;

        const result = await model.generateContent(prompt);
        const limpio = result.response.text().replace(/```json|```/g, '').trim();
        const disposiciones = JSON.parse(limpio);

        return disposiciones.map((disp, index) => ({
            id: `${numeroGaceta.replace(/\s+/g, '-')}-D${index + 1}`,
            numero: numeroGaceta,
            fecha: fecha || '2026-11-29',
            anio: '2026',
            pdfUrl: safePdfUrl,
            materia: disp.sector || 'Constitucional / Administrativo',
            ...disp
        }));
    } catch (err) {
        console.error(`[Monitor Legal] Error en procesarSumarioCompleto para ${numeroGaceta}:`, err.message);
        return [];
    }
}

// Rastreo profundo paginado con navegador real (Puppeteer)
export async function rastrearHistorico2026() {
    console.log('[Monitor Legal] Iniciando rastreo profundo de Gacetas 2026 con Puppeteer...');
    let browser = null;

    try {
        if (!puppeteer) {
            throw new Error('Puppeteer no se encuentra disponible');
        }

        browser = await puppeteer.launch({
            headless: 'new',
            args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
        });

        const page = await browser.newPage();
        await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/128.0.0.0 Safari/537.36');

        // Navegar al buscador oficial y extraer enlaces a PDFs de 2026
        await page.goto('http://www.tsj.gob.ve/gaceta-oficial', { waitUntil: 'networkidle2', timeout: 30000 });

        // Extraer todos los enlaces a PDFs de gacetas del año 2026 visibles en la tabla dinámica
        const gacetasEncontradas = await page.evaluate(() => {
            const filas = Array.from(document.querySelectorAll('table tr, .views-row'));
            const resultados = [];

            for (const fila of filas) {
                const texto = fila.innerText || '';
                const link = fila.querySelector('a[href*=".pdf"]');
                if (link && (texto.includes('2026') || /43\.\d{3}/.test(texto))) {
                    const matchNum = texto.match(/4[23]\.\d{3}/);
                    const matchFecha = texto.match(/\d{2}\/\d{2}\/2026|\d{4}-\d{2}-\d{2}/);
                    resultados.push({
                        numero: matchNum ? `G.O. ${matchNum[0]}` : 'G.O. 2026',
                        fecha: matchFecha ? matchFecha[0] : '2026',
                        pdfUrl: link.href
                    });
                }
            }
            return resultados;
        });

        console.log(`[Monitor Legal] Se detectaron ${gacetasEncontradas.length} PDFs de Gacetas de 2026.`);

        for (const gaceta of gacetasEncontradas) {
            const textoPDF = await extraerTextoPDF(gaceta.pdfUrl);
            if (textoPDF && textoPDF.length > 200) {
                const normasExtraidas = await procesarSumarioCompleto(
                    gaceta.numero,
                    gaceta.fecha,
                    textoPDF,
                    gaceta.pdfUrl
                );
                guardarDB(normasExtraidas);
                console.log(`[Monitor Legal] ${gaceta.numero}: ${normasExtraidas.length} normas sectoriales indexadas.`);
            }
        }
    } catch (error) {
        console.error('[Monitor Legal] Error en rastreo Puppeteer:', error.message);
    } finally {
        if (browser) {
            try { await browser.close(); } catch (_) {}
        }
    }
}
