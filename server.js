import express from 'express';
import path from 'path';
import fs from 'fs';
import cron from 'node-cron';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'gacetas_db.json');
const ANIO_OBJETIVO = '2026';

const genAI = process.env.GEMINI_API_KEY 
    ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) 
    : null;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const RUIDO_BUROCRATICO = [
    'se designa a', 'encargaduría', 'jubilación especial', 'pensión de invalidez',
    'delegación de firma', 'condecoración', 'orden libertadores', 'permiso remunerado'
];

// Headers de navegador real para evitar cachés viejas o bloqueos de servidor
const HTTP_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    'Cache-Control': 'no-cache',
    'Pragma': 'no-cache'
};

export function leerBaseDeDatos() {
    if (!fs.existsSync(DB_FILE)) return [];
    try {
        const datos = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        // Candado: solo devuelve registros del 2026 ordenados del más reciente al más antiguo
        return datos
            .filter(g => (g.fecha && g.fecha.startsWith(ANIO_OBJETIVO)) || (g.anio === ANIO_OBJETIVO))
            .sort((a, b) => {
                const numA = parseInt((a.numero || '0').replace(/\D/g, ''), 10);
                const numB = parseInt((b.numero || '0').replace(/\D/g, ''), 10);
                return numB - numA;
            });
    } catch (e) {
        console.error('Error al leer base de datos:', e.message);
        return [];
    }
}

export function guardarEnBaseDeDatos(nuevasGacetas) {
    const actuales = leerBaseDeDatos();
    const idsExistentes = new Set(actuales.map(g => g.id));
    const unicas = nuevasGacetas.filter(g => !idsExistentes.has(g.id));
    
    if (unicas.length > 0) {
        const actualizado = [...unicas, ...actuales].sort((a, b) => {
            const numA = parseInt((a.numero || '0').replace(/\D/g, ''), 10);
            const numB = parseInt((b.numero || '0').replace(/\D/g, ''), 10);
            return numB - numA;
        });
        fs.writeFileSync(DB_FILE, JSON.stringify(actualizado, null, 2), 'utf8');
        const publicDb = path.join(__dirname, 'public', 'gacetas_db.json');
        if (fs.existsSync(path.join(__dirname, 'public'))) {
            fs.writeFileSync(publicDb, JSON.stringify(actualizado, null, 2), 'utf8');
        }
        console.log(`[Monitor Legal 2026] ${unicas.length} nuevas normas de 2026 agregadas.`);
    }
}

export async function analizarConIA(numeroGaceta, fechaDetectada, textoCrudo, pdfUrl) {
    // Resolver enlace seguro y rápido (Pandectas Digital para evitar caídas gubernamentales)
    const digitos = numeroGaceta ? numeroGaceta.replace(/\D/g, '') : '';
    const safePdfUrl = digitos.length >= 3 
        ? `https://pandectasdigital.blogspot.com/search?q=${digitos}`
        : (pdfUrl && pdfUrl !== '#' && !pdfUrl.includes('imprentanacional.gob.ve') ? pdfUrl : 'https://pandectasdigital.blogspot.com/');

    if (!genAI) {
        return {
            id: numeroGaceta.replace(/\s+/g, '-').replace(/\./g, ''),
            numero: numeroGaceta,
            anio: ANIO_OBJETIVO,
            fecha: fechaDetectada || '2026-11-29',
            pdfUrl: safePdfUrl,
            materia: "Administrativo",
            tipoNorma: "Resolución",
            riesgo: "Medio",
            objeto: textoCrudo.slice(0, 160) + '...',
            sujetosObligados: "Personas naturales y jurídicas en el territorio nacional.",
            accionRequerida: "Verificar publicación íntegra y disposiciones de cumplimiento en Gaceta Oficial.",
            trazabilidad: "Disposición autónoma 2026"
        };
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        
        const prompt = `
        Actúa como un analista legislativo senior en Venezuela. Evalúa el siguiente sumario de Gaceta Oficial del año 2026.
        REGLAS ESTRICTAS:
        1. Si la gaceta NO corresponde al año 2026 (es de 2025, 2024 o anterior), responde únicamente: {"descartar": true}.
        2. Si trata EXCLUSIVAMENTE de nombramientos individuales de funcionarios, jubilaciones o trámites internos sin impacto normativo general, responde únicamente: {"descartar": true}.

        Si es una Ley, Decreto, Providencia, Resolución o Sentencia relevante de 2026, devuelve ÚNICAMENTE un objeto JSON válido (sin markdown) con esta estructura:
        {
            "descartar": false,
            "anio": "2026",
            "fecha": "YYYY-MM-DD (extraída del texto, debe ser de 2026)",
            "materia": "Rama principal (Mercantil, Tributario, Laboral, Financiero, Aduanero, Ambiental, Minero, Telecomunicaciones, Administrativo, Constitucional)",
            "tipoNorma": "Ley | Decreto | Providencia | Resolución | Sentencia",
            "riesgo": "Alto | Medio | Informativo",
            "objeto": "Síntesis ejecutiva directa de qué establece la norma (máximo 2 líneas)",
            "sujetosObligados": "A quiénes aplica o afecta",
            "accionRequerida": "Obligación, prohibición, plazo, tarifa o efecto jurídico inmediato",
            "trazabilidad": "Norma, ley o gaceta anterior que reforma, reglamenta o deroga (si aplica, sino 'Disposición autónoma 2026')"
        }
        
        Gaceta: ${numeroGaceta}
        Texto crudo: ${textoCrudo}
        `;

        const result = await model.generateContent(prompt);
        const respuestaLimpia = result.response.text().replace(/```json|```/g, '').trim();
        const analisis = JSON.parse(respuestaLimpia);

        if (analisis.descartar || (analisis.fecha && !analisis.fecha.startsWith(ANIO_OBJETIVO))) {
            return null;
        }

        return {
            id: numeroGaceta.replace(/\s+/g, '-').replace(/\./g, ''),
            numero: numeroGaceta,
            anio: ANIO_OBJETIVO,
            fecha: analisis.fecha || fechaDetectada,
            pdfUrl: safePdfUrl,
            ...analisis
        };
    } catch (err) {
        console.warn(`[Monitor Legal] Error en análisis con IA para ${numeroGaceta}:`, err.message);
        return null;
    }
}

// Rastreador multi-fuente enfocado en publicaciones 2026
export async function ejecutarRastreoAutomatico() {
    console.log('[Monitor Legal] Buscando Gacetas Oficiales activas de 2026...');
    
    const fuentes = [
        { url: 'https://www.imprentanacional.gob.ve/', base: 'https://www.imprentanacional.gob.ve' },
        { url: 'http://www.tsj.gob.ve/gaceta-oficial', base: 'http://www.tsj.gob.ve' },
        { url: 'https://www.asambleanacional.gob.ve/leyes', base: 'https://www.asambleanacional.gob.ve' }
    ];

    const gacetasProcesadas = [];

    for (const fuente of fuentes) {
        try {
            const { data: html } = await axios.get(fuente.url, { headers: HTTP_HEADERS, timeout: 15000 });
            const $ = cheerio.load(html);

            // Buscar bloques o filas que mencionen explícitamente 2026 o numeración actual (43.xxx)
            const bloques = $('article, tr, .gaceta-item, .views-row, li').toArray();

            for (const el of bloques) {
                const textoCompleto = $(el).text().replace(/\s+/g, ' ').trim();
                const textoLower = textoCompleto.toLowerCase();

                // Filtro duro: debe mencionar 2026 o numeración de gaceta reciente (43.xxx)
                const esDe2026 = textoCompleto.includes('2026') || /43\.\d{3}/.test(textoCompleto);
                if (!esDe2026) continue;

                // Descartar ruido burocrático
                const esRuido = RUIDO_BUROCRATICO.some(r => textoLower.includes(r));
                if (esRuido || textoCompleto.length < 35) continue;

                const matchNumero = textoCompleto.match(/4[23]\.\d{3}/);
                const numeroGaceta = matchNumero ? `G.O. ${matchNumero[0]}` : null;
                let enlace = $(el).find('a').attr('href') || '#';
                if (enlace !== '#' && !enlace.startsWith('http')) {
                    enlace = `${fuente.base}${enlace.startsWith('/') ? '' : '/'}${enlace}`;
                }

                if (numeroGaceta) {
                    const ficha = await analizarConIA(numeroGaceta, '2026-11-29', textoCompleto, enlace);
                    if (ficha) gacetasProcesadas.push(ficha);
                }
            }
        } catch (error) {
            console.warn(`[Monitor Legal] Fuente no disponible temporalmente (${fuente.url}): ${error.message}`);
        }
    }

    guardarEnBaseDeDatos(gacetasProcesadas);
}

cron.schedule('0 8,14 * * *', ejecutarRastreoAutomatico);

app.get('/api/monitor-legal', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json({ gacetas: leerBaseDeDatos() });
});

// Ruta para purgar gacetas viejas y re-escanear solo 2026
app.get('/api/forzar-escaneo', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const solo2026 = leerBaseDeDatos();
    fs.writeFileSync(DB_FILE, JSON.stringify(solo2026, null, 2), 'utf8');
    await ejecutarRastreoAutomatico();
    res.json({ status: 'Base purgada y escaneo 2026 completado', total: leerBaseDeDatos().length });
});

// Fallback para servir index.html en cualquier otra ruta
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (process.argv[1] && process.argv[1].endsWith('server.js')) {
    app.listen(PORT, () => {
        console.log(`Monitor Legislativo 2026 activo en http://localhost:${PORT}`);
        if (leerBaseDeDatos().length === 0) {
            ejecutarRastreoAutomatico();
        }
    });
}
