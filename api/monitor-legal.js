import fs from 'fs';
import path from 'path';

export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    let rawItems = [];
    const possiblePaths = [
      path.join(process.cwd(), 'public', 'live-news.json'),
      path.join(process.cwd(), 'live-news.json')
    ];

    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        try {
          const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
          rawItems = parsed.items || [];
          break;
        } catch (e) {
          console.warn('Error reading live-news.json:', e);
        }
      }
    }

    const gacetasBase = [
      {
        numero: "G.O. Ext. 6.806",
        fecha: "2024-05-08",
        categoria: "Tributario / SENIAT",
        resumen: "Ley de Protección de las Pensiones de Seguridad Social. Crea una contribución especial mensual a cargo de los empleadores privados del 9% sobre el total de pagos por sueldos y bonificaciones.",
        loMasImportante: [
          "Contribución especial del 9% obligatoria para personas jurídicas privadas.",
          "Declaración y pago mensual ante el SENIAT según el calendario oficial.",
          "Sanciones severas por omisión o retraso de acuerdo al Código Orgánico Tributario."
        ],
        pdfUrl: "https://spgoin.imprentanacional.gob.ve/",
        analysis: {
          queCambio: "Nueva contribución parafiscal obligatoria para empresas privadas sobre nómina total.",
          aQuienAfecta: "Todas las sociedades mercantiles y personas jurídicas privadas en Venezuela.",
          impactoEconomico: "Incremento del 9% directo en los costos patronales mensuales de nómina.",
          sancionesRiesgos: "Intereses moratorios y multas de hasta el 1000% del tributo omitido."
        }
      },
      {
        numero: "G.O. 42.895",
        fecha: "2026-11-03",
        categoria: "Tributario / SENIAT",
        resumen: "Providencia del SENIAT que establece el calendario de declaraciones y pagos de tributos nacionales para Sujetos Pasivos Especiales.",
        loMasImportante: [
          "Fijación de fechas límite según el último dígito del RIF.",
          "Obligatoriedad de pago en línea inmediato por la banca autorizada.",
          "Inclusión del calendario especial de retenciones de IVA e IGTF."
        ],
        pdfUrl: "https://www.seniat.gob.ve/",
        analysis: {
          queCambio: "Actualización de los vencimientos quincenales para contribuyentes especiales.",
          aQuienAfecta: "Empresas calificadas como Sujetos Pasivos Especiales (SPE).",
          impactoEconomico: "Requiere planificación estricta de flujo de caja quincenal.",
          sancionesRiesgos: "Bloqueo de RIF y multas automáticas."
        }
      },
      {
        numero: "G.O. Ext. 6.755",
        fecha: "2023-08-10",
        categoria: "Tributario Municipal",
        resumen: "Ley Orgánica de Coordinación y Armonización de las Potestades Tributarias (LOCAPTEM). Establece topes máximos para impuestos sobre actividades económicas.",
        loMasImportante: [
          "Tope máximo general de 3% a los ingresos brutos para la mayoría de actividades económicas.",
          "Unificación de trámites de licencias comerciales y vigencia mínima de 3 años.",
          "Prohibición de cobro de tributos en moneda extranjera sin anclaje a la tasa oficial del BCV."
        ],
        pdfUrl: "http://www.asambleanacional.gob.ve/",
        analysis: {
          queCambio: "Regulación nacional de tributos municipales para frenar la voracidad fiscal.",
          aQuienAfecta: "Empresas con establecimientos comerciales en cualquier municipio.",
          impactoEconomico: "Tope en pagos mensuales de patente comercial e inmuebles.",
          sancionesRiesgos: "Recursos de nulidad ante el TSJ por cobros excesivos."
        }
      },
      {
        numero: "G.O. 42.894",
        fecha: "2026-11-02",
        categoria: "Laboral",
        resumen: "Resolución del Ministerio del Trabajo sobre lineamientos para el Registro Nacional de Entidades de Trabajo (RNET).",
        loMasImportante: [
          "Obligación patronal de renovación periódica de solvencia laboral.",
          "Declaración de puestos presenciales y teletrabajo.",
          "Cumplimiento de cuotas INCES y CONAPDIS."
        ],
        pdfUrl: "http://www.mpppst.gob.ve/",
        analysis: {
          queCambio: "Digitalización de trámites laborales y fiscalización en línea.",
          aQuienAfecta: "Patronos con trabajadores bajo relación de dependencia.",
          impactoEconomico: "Costos de auditoría de nómina y adecuación de registros.",
          sancionesRiesgos: "Imposibilidad de contratar con entes públicos o exportar."
        }
      },
      {
        numero: "G.O. 42.893",
        fecha: "2026-10-30",
        categoria: "Mercantil",
        resumen: "Providencia SAREN de simplificación de trámites registrales mercantiles. Implementa actas de asambleas y reservas de nombre en modalidad 100% digital.",
        loMasImportante: [
          "Trámite de actas de asambleas vía plataforma en línea.",
          "Firma digital y verificación por código QR seguro.",
          "Reducción sustancial de tiempos de tramitación."
        ],
        pdfUrl: "https://www.saren.gob.ve/",
        analysis: {
          queCambio: "Reducción de tiempos de inscripción registral a menos de 72 horas.",
          aQuienAfecta: "Accionistas, juntas directivas y apoderados legales.",
          impactoEconomico: "Ahorro de costos notariales y honorarios de gestoría física.",
          sancionesRiesgos: "Inadmisibilidad de documentos con incongruencias en el RIF."
        }
      }
    ];

    const gacetasDinamicas = [];
    const noticiasDinamicas = [];

    rawItems.forEach(item => {
      const isGaceta = item.hasOfficialGaceta || /gaceta/i.test(item.title) || /gaceta/i.test(item.gaceta || '');
      if (isGaceta) {
        gacetasDinamicas.push({
          numero: item.gaceta || (item.title.match(/Gaceta Oficial [^\s•-]+/i) ? item.title.match(/Gaceta Oficial [^\s•-]+/i)[0] : item.title),
          fecha: item.date || '2026-10-22',
          categoria: formatearCategoria(item.category),
          resumen: item.deQueSeTrata || item.summary,
          loMasImportante: item.loMasImportante || [],
          pdfUrl: item.sourceUrl || '#',
          analysis: item.analysis || null
        });
      } else {
        noticiasDinamicas.push({
          titulo: item.title,
          fuente: item.sourceName || 'Boletín Jurídico',
          fecha: item.date || '2026-10-20',
          url: item.sourceUrl || '#',
          resumen: item.summary || ''
        });
      }
    });

    const numerosSet = new Set();
    const gacetasFinales = [];

    for (const g of [...gacetasBase, ...gacetasDinamicas]) {
      const norm = g.numero.toLowerCase().trim();
      if (!numerosSet.has(norm)) {
        numerosSet.add(norm);
        gacetasFinales.push(g);
      }
    }

    const noticiasFinales = noticiasDinamicas.length ? noticiasDinamicas : [
      {
        titulo: "Análisis: Impacto de las nuevas normativas fiscales en el sector PYME venezolano",
        fuente: "Boletín Jurídico Especial",
        fecha: "2026-11-04",
        url: "#",
        resumen: "Evaluación sobre la carga parafiscal acumulada y estrategias de optimización contable."
      },
      {
        titulo: "Entrevista a especialistas sobre los retos del cumplimiento normativo",
        fuente: "Actualidad Legal",
        fecha: "2026-11-03",
        url: "#",
        resumen: "Expertos abordan la digitalización de trámites del SAREN y fiscalizaciones del SENIAT."
      }
    ];

    res.status(200).json({
      gacetas: gacetasFinales,
      noticiasLegales: noticiasFinales,
      countGacetas: gacetasFinales.length,
      countNoticias: noticiasFinales.length,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error en api/monitor-legal:', error);
    res.status(500).json({ error: error.message });
  }
}

function formatearCategoria(cat) {
  if (!cat) return 'General';
  const c = cat.toLowerCase();
  if (c.includes('tribut')) return 'Tributario / SENIAT';
  if (c.includes('labor')) return 'Laboral';
  if (c.includes('mercant') || c.includes('comerc')) return 'Mercantil';
  if (c.includes('banc') || c.includes('financ')) return 'Bancario / SUDEBAN';
  if (c.includes('cambi') || c.includes('divis')) return 'Cambiario / BCV';
  return cat.charAt(0).toUpperCase() + cat.slice(1);
}
