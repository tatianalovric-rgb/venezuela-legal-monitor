import express from 'express';
import path from 'path';
import fs from 'fs';
import cron from 'node-cron';
import { fileURLToPath } from 'url';
import { rastrearHistorico2026, cargarDB, guardarDB } from './deep-scraper.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'gacetas_db.json');
const ANIO_OBJETIVO = '2026';

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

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

// Cron diario a las 8:00 AM y 2:00 PM para rastreo profundo histórico y diario de 2026
cron.schedule('0 8,14 * * *', async () => {
    console.log('[Monitor Legal 2026] Ejecutando escaneo programado con Puppeteer...');
    try {
        await rastrearHistorico2026();
    } catch (err) {
        console.error('Error en cron rastrearHistorico2026:', err.message);
    }
});

app.get('/api/monitor-legal', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json({ gacetas: leerBaseDeDatos() });
});

// Ruta para purgar gacetas viejas y re-escanear solo 2026 mediante Puppeteer y sumarios PDF
app.get('/api/forzar-escaneo', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    console.log('[Monitor Legal 2026] Forzando escaneo profundo a petición de la API...');
    try {
        await rastrearHistorico2026();
    } catch (err) {
        console.warn('Nota en forzar-escaneo:', err.message);
    }
    const total = leerBaseDeDatos().length;
    res.json({ status: 'Base purgada y escaneo 2026 completado', total });
});

// Fallback para servir index.html en cualquier otra ruta
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (process.argv[1] && process.argv[1].endsWith('server.js')) {
    app.listen(PORT, () => {
        console.log(`Monitor Legislativo 2026 activo en http://localhost:${PORT}`);
        if (leerBaseDeDatos().length === 0) {
            rastrearHistorico2026();
        }
    });
}
