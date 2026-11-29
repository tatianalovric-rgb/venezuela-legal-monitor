import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const token = process.env.VERCEL_TOKEN || (fs.existsSync(path.join(__dirname, '.vercel_token')) ? fs.readFileSync(path.join(__dirname, '.vercel_token'), 'utf8').trim() : '');

async function deploy() {
  console.log('1. Preparando archivos para Vercel...');
  const indexHtml = fs.readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
  const gacetasDb = fs.readFileSync(path.join(__dirname, 'gacetas_db.json'), 'utf8');
  const vercelJson = fs.readFileSync(path.join(__dirname, 'vercel.json'), 'utf8');
  const apiMonitor = fs.readFileSync(path.join(__dirname, 'api', 'monitor-legal.js'), 'utf8');
  const apiEscaneo = fs.existsSync(path.join(__dirname, 'api', 'forzar-escaneo.js'))
    ? fs.readFileSync(path.join(__dirname, 'api', 'forzar-escaneo.js'), 'utf8')
    : '';

  const body = {
    name: 'venezuela-legal-monitor',
    target: 'production',
    files: [
      { file: 'index.html', data: indexHtml },
      { file: 'public/index.html', data: indexHtml },
      { file: 'gacetas_db.json', data: gacetasDb },
      { file: 'public/gacetas_db.json', data: gacetasDb },
      { file: 'vercel.json', data: vercelJson },
      { file: 'api/monitor-legal.js', data: apiMonitor },
      ...(apiEscaneo ? [{ file: 'api/forzar-escaneo.js', data: apiEscaneo }] : [])
    ],
    projectSettings: {
      framework: null
    }
  };

  console.log('2. Enviando despliegue de producción a Vercel...');
  const res = await fetch('https://api.vercel.com/v13/deployments', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(body)
  });

  const data = await res.json();
  console.log('Deploy Status:', res.status);
  console.log('Deploy ID:', data.id);
  console.log('Deploy URL:', data.url);
  console.log('Alias:', data.alias);

  // Asegurar alias de producción esperando a que el deployment esté READY
  if (data.id) {
    console.log('Esperando a que el deployment esté READY...');
    for (let i = 0; i < 15; i++) {
      const poll = await fetch(`https://api.vercel.com/v13/deployments/${data.id}`, {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      const pollData = await poll.json();
      console.log(`Estado actual: ${pollData.readyState}`);
      if (pollData.readyState === 'READY') {
        const aliasRes = await fetch(`https://api.vercel.com/v2/deployments/${data.id}/aliases`, {
          method: 'POST',
          headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ alias: 'venezuela-legal-monitor.vercel.app' })
        });
        const aliasData = await aliasRes.json();
        console.log('Assigned Alias Result:', aliasData);
        break;
      }
      await new Promise(r => setTimeout(r, 2000));
    }
  }

  // Asegurar ssoProtection null
  await fetch('https://api.vercel.com/v9/projects/venezuela-legal-monitor', {
    method: 'PATCH',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ ssoProtection: null })
  });

  console.log('✅ Despliegue en Vercel completado.');
}

deploy().catch(console.error);
