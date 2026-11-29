import fs from 'fs';
import path from 'path';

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

    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        try {
          const gacetas = JSON.parse(fs.readFileSync(p, 'utf8'));
          return res.status(200).json({ gacetas });
        } catch (e) {
          console.warn('Error reading gacetas_db.json:', e.message);
        }
      }
    }

    return res.status(200).json({ gacetas: [] });
  } catch (err) {
    return res.status(500).json({ error: 'Error interno del servidor', details: err.message });
  }
}
