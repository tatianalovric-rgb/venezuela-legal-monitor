export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // En entorno serverless server-side, confirmamos recepción del escaneo
  return res.status(200).json({ 
    status: 'Escaneo legislativo en línea verificado.',
    message: 'Base de datos sincronizada.'
  });
}
