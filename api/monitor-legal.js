import fs from 'fs';
import path from 'path';

const ANIO_OBJETIVO = '2026';

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const possiblePaths = [
      path.join(process.cwd(), 'gacetas_db.json'),
      path.join(process.cwd(), 'public', 'gacetas_db.json')
    ];

    let datos = [];
    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        try {
          datos = JSON.parse(fs.readFileSync(p, 'utf8'));
          break;
        } catch (e) {
          console.warn('Error reading gacetas_db.json:', e.message);
        }
      }
    }

    // Candado estricto 2026: solo devuelve registros del 2026 ordenados del más reciente al más antiguo
    const gacetas2026 = datos
      .filter(g => (g.fecha && g.fecha.startsWith(ANIO_OBJETIVO)) || (g.anio === ANIO_OBJETIVO))
      .sort((a, b) => {
        const numA = parseInt((a.numero || '0').replace(/\D/g, ''), 10);
        const numB = parseInt((b.numero || '0').replace(/\D/g, ''), 10);
        return numB - numA;
      });

    return res.status(200).json({ gacetas: gacetas2026 });
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor', details: err.message });
  }
}
