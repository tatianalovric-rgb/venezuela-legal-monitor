import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import cron from 'node-cron';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { GoogleGenerativeAI } from '@google/generative-ai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'gacetas_db.json');
const PUBLIC_DB_FILE = path.join(__dirname, 'public', 'gacetas_db.json');

const genAI = process.env.GEMINI_API_KEY 
    ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) 
    : null;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

// Exclusión estricta de ruido burocrático (todo lo que NO sea esto, entra a análisis)
const RUIDO_BUROCRATICO = [
    'se designa a', 'encargaduría', 'jubilación especial', 'pensión de invalidez',
    'delegación de firma', 'condecoración', 'orden libertadores', 'permiso remunerado'
];

export function leerBaseDeDatos() {
    const paths = [DB_FILE, PUBLIC_DB_FILE];
    for (const p of paths) {
        if (fs.existsSync(p)) {
            try {
                return JSON.parse(fs.readFileSync(p, 'utf8'));
            } catch (err) {
                console.error(`Error leyendo ${p}:`, err.message);
            }
        }
    }
    return [];
}

export function guardarEnBaseDeDatos(nuevasGacetas) {
    const actuales = leerBaseDeDatos();
    const idsExistentes = new Set(actuales.map(g => g.id));
    const unicas = nuevasGacetas.filter(g => !idsExistentes.has(g.id));
    
    if (unicas.length > 0) {
        const actualizado = [...unicas, ...actuales];
        fs.writeFileSync(DB_FILE, JSON.stringify(actualizado, null, 2), 'utf8');
        if (fs.existsSync(path.join(__dirname, 'public'))) {
            fs.writeFileSync(PUBLIC_DB_FILE, JSON.stringify(actualizado, null, 2), 'utf8');
        }
        console.log(`[Monitor Legal] ${unicas.length} nuevas normas relevantes procesadas.`);
    }
}

export async function analizarConIA(numeroGaceta, fecha, textoCrudo, pdfUrl) {
    if (!genAI) {
        console.log(`[Monitor Legal] GEMINI_API_KEY no configurada. Almacenando ficha base para ${numeroGaceta}`);
        return {
            id: numeroGaceta.replace(/\s+/g, '-').replace(/\./g, ''),
            numero: numeroGaceta,
            fecha,
            pdfUrl,
            materia: "Administrativo",
            tipoNorma: "Resolución",
            riesgo: "Medio",
            objeto: textoCrudo.slice(0, 160) + '...',
            sujetosObligados: "Sujetos sometidos a la jurisdicción de la norma publicada.",
            accionRequerida: "Verificar texto íntegro en la Gaceta Oficial correspondiente.",
            trazabilidad: "Disposición autónoma / nueva"
        };
    }

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        
        const prompt = `
        Actúa como un analista legislativo senior en Venezuela. Evalúa el siguiente sumario de Gaceta Oficial.
        Si el texto trata EXCLUSIVAMENTE de nombramientos individuales de funcionarios, jubilaciones o trámites internos sin impacto normativo general, responde únicamente: {"descartar": true}.
        Si contiene una Ley, Decreto, Providencia, Resolución o Sentencia de interés jurídico, económico, empresarial o ciudadano, devuelve ÚNICAMENTE un objeto JSON válido (sin markdown) con esta estructura:
        {
            "descartar": false,
            "materia": "Identifica la rama principal (ej: Mercantil, Tributario, Laboral, Financiero, Aduanero, Ambiental, Minero, Telecomunicaciones, Administrativo, Constitucional)",
            "tipoNorma": "Ley | Decreto | Providencia | Resolución | Sentencia",
            "riesgo": "Alto | Medio | Informativo",
            "objeto": "Síntesis ejecutiva clara y directa de qué establece la norma (máximo 2 líneas)",
            "sujetosObligados": "A quiénes aplica o afecta (empresas, bancos, contribuyentes, trabajadores, sector específico, ciudadanía)",
            "accionRequerida": "Obligación, prohibición, plazo, tarifa o efecto jurídico inmediato",
            "trazabilidad": "Norma, ley o gaceta anterior que reforma, reglamenta o deroga (si aplica, sino 'Disposición autónoma / nueva')"
        }
        
        Gaceta: ${numeroGaceta} (${fecha})
        Texto crudo: ${textoCrudo}
        `;
        const result = await model.generateContent(prompt);
        const respuestaLimpia = result.response.text().replace(/```json|```/g, '').trim();
        const analisis = JSON.parse(respuestaLimpia);
        if (analisis.descartar) return null;
        
        return {
            id: numeroGaceta.replace(/\s+/g, '-').replace(/\./g, ''),
            numero: numeroGaceta,
            fecha,
            pdfUrl,
            ...analisis
        };
    } catch (err) {
        console.error(`[Monitor Legal] Error en análisis con IA para ${numeroGaceta}:`, err.message);
        return null;
    }
}

export async function ejecutarRastreoAutomatico() {
    console.log('[Monitor Legal] Iniciando escaneo legislativo integral...');
    try {
        const { data: html } = await axios.get('http://www.tsj.gob.ve/gaceta-oficial', { 
            timeout: 15000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });
        const $ = cheerio.load(html);
        const gacetasProcesadas = [];
        const elementos = $('.gaceta-item, tr').slice(0, 15).toArray();
        
        for (const el of elementos) {
            const textoCompleto = $(el).text().trim();
            const textoLower = textoCompleto.toLowerCase();
            // Descarte rápido por palabras de trámite interno
            const esRuido = RUIDO_BUROCRATICO.some(ruido => textoLower.includes(ruido));
            if (esRuido || textoCompleto.length < 30) continue;
            
            const matchNumero = textoCompleto.match(/4\d\.\d{3}/) || textoCompleto.match(/6\.\d{3}/);
            const numeroGaceta = matchNumero ? `G.O. ${matchNumero[0]}` : null;
            
            // Construir enlace directo seguro y rápido (Pandectas Digital para evitar caídas gubernamentales)
            const digitos = matchNumero ? matchNumero[0].replace(/\D/g, '') : '';
            const safePdfUrl = digitos.length >= 3 
                ? `https://pandectasdigital.blogspot.com/search?q=${digitos}`
                : 'https://pandectasdigital.blogspot.com/';

            if (numeroGaceta) {
                const ficha = await analizarConIA(
                    numeroGaceta,
                    new Date().toISOString().split('T')[0],
                    textoCompleto,
                    safePdfUrl
                );
                if (ficha) gacetasProcesadas.push(ficha);
            }
        }
        
        guardarEnBaseDeDatos(gacetasProcesadas);
    } catch (error) {
        console.error('[Monitor Legal] Error en el rastreo:', error.message);
    }
}

// Escaneo periódico a las 8am y 2pm
cron.schedule('0 8,14 * * *', ejecutarRastreoAutomatico);

app.get('/api/monitor-legal', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json({ gacetas: leerBaseDeDatos() });
});

app.get('/api/forzar-escaneo', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    await ejecutarRastreoAutomatico();
    res.json({ status: 'Escaneo legislativo completado', total: leerBaseDeDatos().length });
});

// Ruta raíz sirve index.html
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Monitor Legislativo Integral activo en http://localhost:${PORT}`);
    if (leerBaseDeDatos().length === 0) ejecutarRastreoAutomatico();
});
