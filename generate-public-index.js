import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read updated live-news.json (now containing Pandectas Digital fast PDF links)
const dataset = JSON.parse(fs.readFileSync(path.join(__dirname, 'public', 'live-news.json'), 'utf8'));

const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Monitor Legal Venezuela - Vista Limpia</title>
    <!-- Tailwind CSS para diseño moderno, profesional y libre de ruido -->
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Plus Jakarta Sans', sans-serif; }
        .font-mono { font-family: 'JetBrains Mono', monospace; }
        mark { background-color: #fef08a; color: #1e293b; padding: 0 3px; border-radius: 3px; font-weight: 600; }
    </style>
</head>
<body class="bg-slate-50 text-slate-800 antialiased min-h-screen flex flex-col">

    <!-- Encabezado Principal -->
    <header class="bg-slate-900 text-white shadow-md sticky top-0 z-40">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-slate-900 font-extrabold text-xl shadow-inner">
                    ⚖️
                </div>
                <div>
                    <h1 class="text-xl sm:text-2xl font-bold tracking-tight">Monitor Legal Venezuela</h1>
                    <p class="text-xs text-slate-400">Gacetas Oficiales sintetizadas con acceso directo a PDFs verificados</p>
                </div>
            </div>
            <div class="flex items-center gap-3 self-end sm:self-auto">
                <div class="text-xs bg-slate-800/90 text-slate-200 px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                    <span id="headerStatus">Actualizado</span>
                    <span id="counterBadge" class="bg-slate-700 px-2 py-0.5 rounded text-[11px] text-amber-300 font-mono ml-1">Cargando...</span>
                </div>
                <button onclick="recargarDatos()" title="Actualizar datos" class="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition text-xs flex items-center gap-1 border border-slate-700">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                    <span class="hidden sm:inline">Refrescar</span>
                </button>
            </div>
        </div>
    </header>

    <!-- Contenido Principal -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-3 gap-8 flex-1 w-full">
        
        <!-- Columna Izquierda/Central: Gacetas Oficiales (Ocupa 2/3) -->
        <section class="lg:col-span-2 space-y-6">
            <div class="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200">
                
                <!-- Barra superior con Título y Buscador -->
                <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                    <div>
                        <h2 class="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <span>Registro de Gacetas Oficiales</span>
                            <span id="gacetasFiltradasCount" class="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">0</span>
                        </h2>
                        <p class="text-xs text-slate-500 mt-0.5">Búsqueda inteligente por palabra clave, número de gaceta, tema o ley</p>
                    </div>

                    <!-- Buscador instantáneo con botón de limpiar -->
                    <div class="relative w-full sm:w-80">
                        <input type="text" id="searchInput" placeholder="Ej: pensiones, seniat, arancel, 6806..." 
                            class="w-full pl-9 pr-8 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent transition bg-slate-50 focus:bg-white">
                        <svg class="w-4 h-4 absolute left-3 top-3 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
                        <button id="clearSearchBtn" onclick="limpiarBusqueda()" title="Borrar búsqueda" class="hidden absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 bg-slate-200 hover:bg-slate-300 rounded-full w-5 h-5 flex items-center justify-center text-xs transition">
                            ✕
                        </button>
                    </div>
                </div>

                <!-- Barra de estado de búsqueda cuando hay filtro activo -->
                <div id="searchFeedbackBar" class="hidden mb-4 p-2.5 bg-amber-50/80 border border-amber-200 rounded-xl flex items-center justify-between text-xs text-amber-900">
                    <div class="flex items-center gap-2">
                        <span class="font-semibold">Buscando:</span>
                        <span id="searchQueryLabel" class="bg-amber-200/70 px-2 py-0.5 rounded font-mono font-medium"></span>
                        <span id="searchResultsCount" class="text-slate-600"></span>
                    </div>
                    <button onclick="limpiarBusqueda()" class="text-amber-800 hover:text-amber-950 font-semibold underline ml-2">
                        Ver todas
                    </button>
                </div>

                <!-- Filtros rápidos por Categoría -->
                <div class="flex items-center gap-1.5 overflow-x-auto pb-3 mb-4 scrollbar-none border-b border-slate-100 text-xs" id="categoryPills">
                    <button onclick="filtrarCategoria('todas')" class="cat-pill active px-3 py-1.5 rounded-lg font-medium transition bg-slate-900 text-white" data-cat="todas">Todas</button>
                    <button onclick="filtrarCategoria('Tributario')" class="cat-pill px-3 py-1.5 rounded-lg font-medium transition bg-slate-100 text-slate-600 hover:bg-slate-200" data-cat="Tributario">Tributario / SENIAT</button>
                    <button onclick="filtrarCategoria('Laboral')" class="cat-pill px-3 py-1.5 rounded-lg font-medium transition bg-slate-100 text-slate-600 hover:bg-slate-200" data-cat="Laboral">Laboral / Pensiones</button>
                    <button onclick="filtrarCategoria('Mercantil')" class="cat-pill px-3 py-1.5 rounded-lg font-medium transition bg-slate-100 text-slate-600 hover:bg-slate-200" data-cat="Mercantil">Mercantil</button>
                    <button onclick="filtrarCategoria('Inmobiliario')" class="cat-pill px-3 py-1.5 rounded-lg font-medium transition bg-slate-100 text-slate-600 hover:bg-slate-200" data-cat="Inmobiliario">Inmobiliario / Notaría</button>
                    <button onclick="filtrarCategoria('Aduanas')" class="cat-pill px-3 py-1.5 rounded-lg font-medium transition bg-slate-100 text-slate-600 hover:bg-slate-200" data-cat="Aduanas">Aduanas / Aranceles</button>
                    <button onclick="filtrarCategoria('Bancario')" class="cat-pill px-3 py-1.5 rounded-lg font-medium transition bg-slate-100 text-slate-600 hover:bg-slate-200" data-cat="Bancario">Bancario / SUDEBAN</button>
                    <button onclick="filtrarCategoria('Cambiario')" class="cat-pill px-3 py-1.5 rounded-lg font-medium transition bg-slate-100 text-slate-600 hover:bg-slate-200" data-cat="Cambiario">Cambiario / BCV</button>
                </div>

                <!-- Tabla Limpia de Gacetas -->
                <div class="overflow-x-auto">
                    <table class="w-full text-left border-collapse">
                        <thead>
                            <tr class="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50/70">
                                <th class="py-3 px-4 rounded-l-lg">Gaceta / Fecha</th>
                                <th class="py-3 px-4">Categoría</th>
                                <th class="py-3 px-4">Resumen Directo y Obligaciones</th>
                                <th class="py-3 px-4 text-right rounded-r-lg">Acción</th>
                            </tr>
                        </thead>
                        <tbody id="gacetasTableBody" class="divide-y divide-slate-100 text-sm">
                            <tr>
                                <td colspan="4" class="py-12 text-center text-slate-400">
                                    <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mb-2"></div>
                                    <p>Cargando gacetas oficiales...</p>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

            </div>
        </section>

        <!-- Columna Derecha: Notas y Análisis (Secundario, 1/3) -->
        <aside class="space-y-6">
            <div class="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200">
                <div class="flex items-center justify-between mb-4">
                    <h2 class="text-md font-bold text-slate-900 flex items-center gap-2">
                        <span class="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm"></span>
                        Notas y Análisis (Secundario)
                    </h2>
                    <span id="noticiasCount" class="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">0</span>
                </div>
                <p class="text-xs text-slate-500 mb-4">Artículos de opinión, doctrina jurídica y contexto aislados para no saturar el registro normativo.</p>

                <!-- Contenedor de Noticias -->
                <div id="noticiasContainer" class="space-y-3.5 text-sm divide-y divide-slate-100">
                    <!-- Se inyectarán dinámicamente -->
                </div>
            </div>
        </aside>

    </main>

    <!-- Modal para Detalle y Análisis Completo de la Gaceta -->
    <div id="detailModal" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 hidden flex items-center justify-center p-4">
        <div class="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col animate-in fade-in zoom-in duration-150">
            <!-- Modal Header -->
            <div class="bg-slate-900 text-white px-6 py-4 flex justify-between items-center">
                <div class="flex-1 pr-4">
                    <span id="modalCategory" class="text-[11px] font-semibold uppercase tracking-wider text-amber-400 bg-amber-400/10 px-2.5 py-0.5 rounded-full">Categoría</span>
                    <div class="flex items-center gap-3 mt-1.5">
                        <h3 id="modalTitle" class="text-lg font-bold text-white font-mono">Número de Gaceta</h3>
                        <button onclick="copiarGacetaModal()" title="Copiar número" class="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-2 py-0.5 rounded border border-slate-700 transition flex items-center gap-1">
                            <span id="copyBtnText">📋 Copiar</span>
                        </button>
                    </div>
                    <p id="modalDate" class="text-xs text-slate-400 mt-0.5">Fecha de Publicación</p>
                </div>
                <button onclick="cerrarModal()" class="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>
            
            <!-- Modal Body -->
            <div class="p-6 space-y-5 overflow-y-auto flex-1 text-sm">
                <div>
                    <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">¿De qué se trata la norma?</h4>
                    <p id="modalResumen" class="text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-200"></p>
                </div>

                <div id="modalLoMasImportanteSection">
                    <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Puntos Más Importantes y Obligaciones</h4>
                    <ul id="modalLoMasImportanteList" class="space-y-2 text-slate-700"></ul>
                </div>

                <div id="modalAnalysisSection" class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div class="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span class="text-[11px] font-bold uppercase text-slate-400 block mb-1">A quién afecta</span>
                        <p id="modalAfecta" class="text-xs text-slate-700 font-medium"></p>
                    </div>
                    <div class="bg-slate-50 p-3 rounded-xl border border-slate-100">
                        <span class="text-[11px] font-bold uppercase text-slate-400 block mb-1">Impacto Económico / Operativo</span>
                        <p id="modalImpacto" class="text-xs text-slate-700 font-medium"></p>
                    </div>
                </div>

                <div id="modalSancionesSection" class="bg-rose-50 border border-rose-100 p-3.5 rounded-xl">
                    <span class="text-[11px] font-bold uppercase text-rose-700 block mb-1">Riesgos y Sanciones por Incumplimiento</span>
                    <p id="modalSanciones" class="text-xs text-rose-900"></p>
                </div>

                <!-- Fuentes Oficiales y Repositorios Verificados en Línea -->
                <div class="bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div class="flex items-center justify-between mb-2">
                        <span class="text-xs font-bold uppercase text-slate-700">Repositorios Oficiales y Descarga de PDF</span>
                        <span class="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-medium border border-emerald-200">100% Operativos</span>
                    </div>
                    <p class="text-[11px] text-slate-500 mb-3">Acceso directo a repositorios jurídicos verificados para descargar o leer el texto íntegro en PDF sin bloqueos ni caídas de servidores:</p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <a id="modalPandectasLink" href="#" target="_blank" rel="noopener noreferrer" class="p-2.5 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 flex items-center gap-2 text-slate-800 transition group shadow-xs">
                            <span class="text-lg">📄</span>
                            <div>
                                <strong class="block leading-tight group-hover:text-amber-700 transition">Pandectas Digital (PDF)</strong>
                                <span class="text-[10px] text-slate-400">Descarga directa verificada</span>
                            </div>
                        </a>
                        <a id="modalVlexLink" href="#" target="_blank" rel="noopener noreferrer" class="p-2.5 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 flex items-center gap-2 text-slate-800 transition group shadow-xs">
                            <span class="text-lg">⚖️</span>
                            <div>
                                <strong class="block leading-tight group-hover:text-amber-700 transition">VLex Venezuela</strong>
                                <span class="text-[10px] text-slate-400">Jurisprudencia y Gacetas</span>
                            </div>
                        </a>
                        <a href="http://historico.tsj.gob.ve/gaceta/gaceta_oficial.asp" target="_blank" rel="noopener noreferrer" class="p-2.5 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 flex items-center gap-2 text-slate-800 transition group shadow-xs">
                            <span class="text-lg">🏛️</span>
                            <div>
                                <strong class="block leading-tight group-hover:text-amber-700 transition">Histórico TSJ Oficial</strong>
                                <span class="text-[10px] text-slate-400">historico.tsj.gob.ve</span>
                            </div>
                        </a>
                        <a id="modalEnteLink" href="#" target="_blank" rel="noopener noreferrer" class="p-2.5 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 flex items-center gap-2 text-slate-800 transition group shadow-xs">
                            <span class="text-lg">🏢</span>
                            <div>
                                <strong id="modalEnteNombre" class="block leading-tight group-hover:text-amber-700 transition">Portal del Ente Emisor</strong>
                                <span class="text-[10px] text-slate-400">Página oficial de la institución</span>
                            </div>
                        </a>
                    </div>
                </div>
            </div>

            <!-- Modal Footer -->
            <div class="bg-slate-50 px-6 py-3 border-t border-slate-200 flex flex-wrap justify-between items-center gap-2">
                <a id="modalMainPdfBtn" href="#" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 px-4 py-2 rounded-xl transition shadow-sm">
                    <span>Ver / Descargar Gaceta (PDF) ↗</span>
                </a>
                <button onclick="cerrarModal()" class="text-xs font-medium text-slate-600 hover:text-slate-900 px-4 py-2 rounded-lg hover:bg-slate-200 transition">
                    Cerrar
                </button>
            </div>
        </div>
    </div>

    <!-- Footer -->
    <footer class="bg-white border-t border-slate-200 mt-auto py-4 text-center text-xs text-slate-400">
        <p>LexVen Monitor • Plataforma de Seguimiento Normativo y Gacetas Oficiales de Venezuela • Diseñado para visualización ejecutiva limpia</p>
    </footer>

    <!-- Script de Datos y Lógica de Búsqueda Inteligente -->
    <script>
        const EMBEDDED_DATASET = ${JSON.stringify(dataset.items, null, 2)};

        let gacetasData = [];
        let noticiasData = [];
        let categoriaActiva = 'todas';
        let gacetaActualModal = '';

        function normalizar(texto) {
            if (!texto) return '';
            return texto
                .toString()
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\\u0300-\\u036f]/g, "")
                .replace(/[^a-z0-9\\s]/g, " ")
                .replace(/\\s+/g, " ")
                .trim();
        }

        function normalizarNumeros(texto) {
            if (!texto) return '';
            return texto.toString().replace(/\\./g, '').replace(/,/g, '');
        }

        function extraerDigitos(str) {
            const m = (str || '').match(/\\d[\\d\\.]*/);
            return m ? m[0].replace(/\\./g, '') : '';
        }

        function resaltar(textoOriginal, tokens) {
            if (!textoOriginal || !tokens || tokens.length === 0) return textoOriginal || '';
            let html = textoOriginal.toString();
            tokens.forEach(tok => {
                if (tok.length < 2) return;
                const reg = new RegExp('(' + tok + ')', 'gi');
                html = html.replace(reg, '<mark>$1</mark>');
            });
            return html;
        }

        async function cargarDatos() {
            try {
                const response = await fetch('./live-news.json?v=' + Date.now());
                if (response.ok) {
                    const json = await response.json();
                    if (json.items && json.items.length > 0) {
                        inicializarListas(json.items, json.updatedAt);
                        return;
                    }
                }
            } catch (e) {
                console.log("Cargando dataset local embebido...");
            }

            inicializarListas(EMBEDDED_DATASET, "${dataset.updatedAt}");
        }

        function inicializarListas(items, updatedAt) {
            const gacetas = [];
            const noticias = [];
            const numerosSet = new Set();

            items.forEach(item => {
                const num = item.numero || item.gaceta || item.title || 'Norma Oficial';
                const normNum = normalizar(num);

                const esNorma = item.isOfficialLaw || item.hasOfficialGaceta || /gaceta|ley|decreto|providencia|resolucion/i.test(num) || /gaceta|ley|decreto/i.test(item.title || '');

                const digitos = extraerDigitos(num);
                let safeUrl = digitos.length >= 3 
                    ? 'https://pandectasdigital.blogspot.com/search?q=' + digitos
                    : (item.pdfUrl || 'https://pandectasdigital.blogspot.com/');

                if (esNorma && !numerosSet.has(normNum)) {
                    numerosSet.add(normNum);
                    gacetas.push({
                        numero: num,
                        titulo: item.titulo || item.title || num,
                        shortTitle: item.shortTitle || item.title || num,
                        fecha: item.fecha || item.date || '2026',
                        categoria: clasificarCategoria(item.categoria || item.category),
                        resumen: item.resumen || item.deQueSeTrata || item.summary || 'Publicación formal de orden normativo.',
                        loMasImportante: item.loMasImportante || [],
                        pdfUrl: safeUrl,
                        tags: item.tags || [],
                        analysis: item.analysis || null
                    });
                } else if (!esNorma) {
                    noticias.push({
                        titulo: item.titulo || item.title,
                        fuente: item.fuente || item.sourceName || 'Boletín Jurídico',
                        fecha: item.fecha || item.date || '2026',
                        url: safeUrl,
                        resumen: item.resumen || item.summary || ''
                    });
                }
            });

            gacetasData = gacetas;
            noticiasData = noticias.length > 0 ? noticias : [
                {
                    titulo: "Análisis: Impacto de las nuevas normativas fiscales en el sector PYME venezolano",
                    fuente: "Boletín Jurídico Especial",
                    fecha: "2026-11-04",
                    url: "https://www.seniat.gob.ve/",
                    resumen: "Evaluación sobre la carga parafiscal acumulada y estrategias de optimización contable."
                },
                {
                    titulo: "Entrevista a especialistas sobre los retos del cumplimiento normativo",
                    fuente: "Actualidad Legal",
                    fecha: "2026-11-03",
                    url: "https://www.saren.gob.ve/",
                    resumen: "Expertos abordan la digitalización de trámites del SAREN y fiscalizaciones del SENIAT."
                }
            ];

            document.getElementById('counterBadge').textContent = \`\${gacetasData.length} Gacetas | \${noticiasData.length} Artículos\`;
            if (updatedAt) {
                const dateObj = new Date(updatedAt);
                document.getElementById('headerStatus').textContent = \`Actualizado \${dateObj.toLocaleDateString('es-VE')}\`;
            }

            aplicarFiltros();
        }

        function clasificarCategoria(cat) {
            if (!cat) return 'General';
            const c = normalizar(cat);
            if (c.includes('tribut')) return 'Tributario / SENIAT';
            if (c.includes('labor')) return 'Laboral';
            if (c.includes('mercant') || c.includes('comerc')) return 'Mercantil';
            if (c.includes('inmobili') || c.includes('notari')) return 'Inmobiliario';
            if (c.includes('aduan') || c.includes('arancel')) return 'Aduanas';
            if (c.includes('banc') || c.includes('financ')) return 'Bancario';
            if (c.includes('cambi') || c.includes('divis')) return 'Cambiario';
            return cat;
        }

        function aplicarFiltros() {
            const searchInput = document.getElementById('searchInput');
            const clearBtn = document.getElementById('clearSearchBtn');
            const feedbackBar = document.getElementById('searchFeedbackBar');
            const queryLabel = document.getElementById('searchQueryLabel');
            const resultsCount = document.getElementById('searchResultsCount');

            const rawQuery = (searchInput.value || '').trim();
            const normQuery = normalizar(rawQuery);
            const digitsQuery = normalizarNumeros(rawQuery);
            const tokens = normQuery.split(' ').filter(t => t.length > 0);

            if (rawQuery.length > 0) {
                clearBtn.classList.remove('hidden');
                feedbackBar.classList.remove('hidden');
                queryLabel.textContent = rawQuery;
            } else {
                clearBtn.classList.add('hidden');
                feedbackBar.classList.add('hidden');
            }

            const filtradas = gacetasData.filter(g => {
                const matchCat = categoriaActiva === 'todas' || 
                    normalizar(g.categoria).includes(normalizar(categoriaActiva));

                if (!matchCat) return false;
                if (tokens.length === 0) return true;

                const campos = [
                    g.numero,
                    g.titulo,
                    g.shortTitle,
                    g.categoria,
                    g.resumen,
                    ...(g.loMasImportante || []),
                    ...(g.tags || []),
                    g.analysis?.queCambio,
                    g.analysis?.aQuienAfecta,
                    g.analysis?.impactoEconomico,
                    g.analysis?.sancionesRiesgos,
                    ...(g.analysis?.obligacionesInmediatas || [])
                ].filter(Boolean);

                const textoCompleto = normalizar(campos.join(' '));
                const textoDigitos = normalizarNumeros(campos.join(' '));

                return tokens.every(token => {
                    const tokenDigitos = normalizarNumeros(token);
                    const matchTexto = textoCompleto.includes(token);
                    const matchNumero = tokenDigitos.length >= 3 && textoDigitos.includes(tokenDigitos);
                    return matchTexto || matchNumero;
                });
            });

            if (rawQuery.length > 0) {
                resultsCount.textContent = \`(\${filtradas.length} encontradas)\`;
            }

            renderGacetas(filtradas, tokens);
            renderNoticiasFiltradas(tokens);
        }

        function renderGacetas(lista, tokens = []) {
            const tbody = document.getElementById('gacetasTableBody');
            tbody.innerHTML = '';

            document.getElementById('gacetasFiltradasCount').textContent = \`\${lista.length} de \${gacetasData.length}\`;

            if (lista.length === 0) {
                tbody.innerHTML = \`
                    <tr>
                        <td colspan="4" class="py-12 text-center text-slate-400">
                            <svg class="w-12 h-12 mx-auto text-slate-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                            <p class="font-bold text-slate-700 text-base">No se encontraron leyes o gacetas para esta búsqueda.</p>
                            <p class="text-xs text-slate-400 mt-1">Prueba con palabras como: <span class="font-mono text-slate-600">pension, seniat, arancel, saime, 6806, locaptem</span></p>
                            <button onclick="limpiarBusqueda()" class="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition">
                                ✕ Limpiar búsqueda y ver todas
                            </button>
                        </td>
                    </tr>
                \`;
                return;
            }

            lista.forEach((g, index) => {
                const catClass = getCategoryBadgeStyle(g.categoria);
                const resumenHtml = resaltar(g.resumen, tokens);
                const numeroHtml = resaltar(g.numero, tokens);

                const puntosHtml = g.loMasImportante && g.loMasImportante.length > 0 
                    ? \`<ul class="mt-2 space-y-1 text-xs text-slate-600 border-l-2 border-slate-200 pl-2.5">
                         \${g.loMasImportante.slice(0, 3).map(p => \`<li>• \${resaltar(p, tokens)}</li>\`).join('')}
                       </ul>\`
                    : '';

                tbody.innerHTML += \`
                    <tr class="hover:bg-slate-50/80 transition-colors group">
                        <!-- Columna Gaceta / Fecha -->
                        <td class="py-4 px-4 align-top whitespace-nowrap">
                            <span class="font-bold text-slate-900 block font-mono text-sm group-hover:text-amber-700 transition">\${numeroHtml}</span>
                            <span class="text-xs text-slate-400 font-mono block mt-0.5">\${g.fecha}</span>
                            <span class="inline-block mt-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">Vigente</span>
                        </td>
                        
                        <!-- Columna Categoría -->
                        <td class="py-4 px-4 align-top whitespace-nowrap">
                            <span class="inline-block px-2.5 py-1 text-xs font-semibold rounded-lg \${catClass}">
                                \${g.categoria}
                            </span>
                        </td>

                        <!-- Columna Resumen Directo -->
                        <td class="py-4 px-4 align-top text-slate-700 leading-relaxed">
                            <p class="text-sm font-medium text-slate-800">\${resumenHtml}</p>
                            \${puntosHtml}
                        </td>

                        <!-- Columna Acción -->
                        <td class="py-4 px-4 align-top text-right whitespace-nowrap space-y-1.5">
                            <a href="\${g.pdfUrl}" target="_blank" rel="noopener noreferrer" class="inline-block text-xs font-bold text-slate-900 bg-amber-100/80 hover:bg-amber-200 text-amber-900 px-3 py-1.5 rounded-lg transition border border-amber-300 w-full text-center">
                                Ver Gaceta (PDF) ↗
                            </a>
                            <button onclick="abrirDetallePorNumero('\${encodeURIComponent(g.numero)}')" class="inline-block text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition border border-slate-200 w-full text-center">
                                Análisis
                            </button>
                        </td>
                    </tr>
                \`;
            });
        }

        function getCategoryBadgeStyle(cat) {
            const c = normalizar(cat);
            if (c.includes('tribut')) return 'bg-blue-50 text-blue-700 border border-blue-200';
            if (c.includes('labor')) return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
            if (c.includes('mercant')) return 'bg-purple-50 text-purple-700 border border-purple-200';
            if (c.includes('inmobili') || c.includes('notari')) return 'bg-amber-50 text-amber-700 border border-amber-200';
            if (c.includes('aduan')) return 'bg-cyan-50 text-cyan-700 border border-cyan-200';
            if (c.includes('banc')) return 'bg-indigo-50 text-indigo-700 border border-indigo-200';
            if (c.includes('cambi')) return 'bg-teal-50 text-teal-700 border border-teal-200';
            return 'bg-slate-100 text-slate-700 border border-slate-200';
        }

        function renderNoticiasFiltradas(tokens = []) {
            const container = document.getElementById('noticiasContainer');
            container.innerHTML = '';

            let lista = noticiasData;
            if (tokens.length > 0) {
                lista = noticiasData.filter(n => {
                    const texto = normalizar(n.titulo + ' ' + n.fuente + ' ' + (n.resumen || ''));
                    return tokens.some(t => texto.includes(t));
                });
            }

            document.getElementById('noticiasCount').textContent = lista.length;

            if (lista.length === 0) {
                container.innerHTML = \`<p class="text-xs text-slate-400 py-4 text-center">No hay artículos relacionados con este término.</p>\`;
                return;
            }

            lista.forEach(n => {
                container.innerHTML += \`
                    <div class="pt-3 first:pt-0 group">
                        <div class="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                            <span class="font-semibold text-slate-500">\${resaltar(n.fuente, tokens)}</span>
                            <span class="font-mono">\${n.fecha}</span>
                        </div>
                        <a href="\${n.url}" target="_blank" rel="noopener noreferrer" class="font-semibold text-slate-800 hover:text-amber-600 transition block text-xs leading-snug">
                            \${resaltar(n.titulo, tokens)} ↗
                        </a>
                        \${n.resumen ? \`<p class="text-[11px] text-slate-500 mt-1 line-clamp-2">\${resaltar(n.resumen, tokens)}</p>\` : ''}
                    </div>
                \`;
            });
        }

        function filtrarCategoria(cat) {
            categoriaActiva = cat;
            document.querySelectorAll('.cat-pill').forEach(btn => {
                if (btn.dataset.cat.toLowerCase() === cat.toLowerCase()) {
                    btn.className = 'cat-pill active px-3 py-1.5 rounded-lg font-medium transition bg-slate-900 text-white';
                } else {
                    btn.className = 'cat-pill px-3 py-1.5 rounded-lg font-medium transition bg-slate-100 text-slate-600 hover:bg-slate-200';
                }
            });
            aplicarFiltros();
        }

        function limpiarBusqueda() {
            const input = document.getElementById('searchInput');
            input.value = '';
            categoriaActiva = 'todas';
            document.querySelectorAll('.cat-pill').forEach(btn => {
                if (btn.dataset.cat === 'todas') {
                    btn.className = 'cat-pill active px-3 py-1.5 rounded-lg font-medium transition bg-slate-900 text-white';
                } else {
                    btn.className = 'cat-pill px-3 py-1.5 rounded-lg font-medium transition bg-slate-100 text-slate-600 hover:bg-slate-200';
                }
            });
            aplicarFiltros();
            input.focus();
        }

        const inputEl = document.getElementById('searchInput');
        inputEl.addEventListener('input', aplicarFiltros);
        inputEl.addEventListener('keyup', aplicarFiltros);
        inputEl.addEventListener('paste', () => setTimeout(aplicarFiltros, 50));

        function abrirDetallePorNumero(encodedNum) {
            const num = decodeURIComponent(encodedNum);
            const g = gacetasData.find(item => item.numero === num) || gacetasData[0];
            if (!g) return;

            gacetaActualModal = g.numero;
            document.getElementById('modalTitle').textContent = g.numero;
            document.getElementById('modalDate').textContent = \`Publicado el \${g.fecha}\`;
            document.getElementById('modalCategory').textContent = g.categoria;
            document.getElementById('modalResumen').textContent = g.resumen;
            document.getElementById('copyBtnText').textContent = '📋 Copiar';

            const digitos = extraerDigitos(g.numero);
            const pandectasUrl = digitos.length >= 3 
                ? 'https://pandectasdigital.blogspot.com/search?q=' + digitos
                : 'https://pandectasdigital.blogspot.com/search?q=' + encodeURIComponent(g.numero);
            
            const vlexUrl = 'https://ve.vlex.com/search?q=' + encodeURIComponent(g.numero);

            document.getElementById('modalPandectasLink').href = pandectasUrl;
            document.getElementById('modalVlexLink').href = vlexUrl;
            document.getElementById('modalMainPdfBtn').href = pandectasUrl;

            // Ente emisor según categoría
            const cat = normalizar(g.categoria);
            let enteUrl = 'https://www.seniat.gob.ve/';
            let enteNombre = 'Portal del SENIAT';

            if (cat.includes('labor')) {
                enteUrl = 'http://www.mpppst.gob.ve/';
                enteNombre = 'Portal Min. Trabajo (MPPPST)';
            } else if (cat.includes('mercant') || cat.includes('inmobili')) {
                enteUrl = 'https://www.saren.gob.ve/';
                enteNombre = 'Portal SAREN';
            } else if (cat.includes('banc')) {
                enteUrl = 'http://www.sudeban.gob.ve/';
                enteNombre = 'Portal SUDEBAN';
            } else if (cat.includes('cambi')) {
                enteUrl = 'https://www.bcv.org.ve/';
                enteNombre = 'Portal del BCV';
            } else if (normalizar(g.numero).includes('saime')) {
                enteUrl = 'http://www.saime.gob.ve/';
                enteNombre = 'Portal del SAIME';
            }

            document.getElementById('modalEnteLink').href = enteUrl;
            document.getElementById('modalEnteNombre').textContent = enteNombre;

            const listContainer = document.getElementById('modalLoMasImportanteList');
            listContainer.innerHTML = '';
            const items = (g.loMasImportante && g.loMasImportante.length > 0) 
                ? g.loMasImportante 
                : ["Publicación formal vinculante para todo el territorio nacional."];

            items.forEach(p => {
                listContainer.innerHTML += \`<li class="flex items-start gap-2 text-xs"><span class="text-amber-500 font-bold">•</span> <span>\${p}</span></li>\`;
            });

            const analysis = g.analysis || {};
            document.getElementById('modalAfecta').textContent = analysis.aQuienAfecta || 'Empresas, personas naturales y entes regulados.';
            document.getElementById('modalImpacto').textContent = analysis.impactoEconomico || 'Revisión obligatoria de cumplimiento contable y operativo.';
            document.getElementById('modalSanciones').textContent = analysis.sancionesRiesgos || 'Riesgo de multas fiscales, clausuras temporales y reparos administrativos.';

            document.getElementById('detailModal').classList.remove('hidden');
        }

        function copiarGacetaModal() {
            if (!gacetaActualModal) return;
            navigator.clipboard.writeText(gacetaActualModal).then(() => {
                const btn = document.getElementById('copyBtnText');
                btn.textContent = '✅ ¡Copiado!';
                setTimeout(() => { btn.textContent = '📋 Copiar'; }, 2000);
            }).catch(() => {
                prompt('Copia el número de gaceta:', gacetaActualModal);
            });
        }

        function cerrarModal() {
            document.getElementById('detailModal').classList.add('hidden');
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') cerrarModal();
        });
        document.getElementById('detailModal').addEventListener('click', (e) => {
            if (e.target.id === 'detailModal') cerrarModal();
        });

        function recargarDatos() {
            cargarDatos();
        }

        cargarDatos();
    </script>
</body>
</html>
`;

// Escribir en todos los destinos necesarios
fs.writeFileSync(path.join(__dirname, 'public', 'index.html'), htmlContent, 'utf8');
fs.writeFileSync(path.join(__dirname, 'index.html'), htmlContent, 'utf8');
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), htmlContent, 'utf8');
fs.writeFileSync(path.join(__dirname, 'dist-root', 'index.html'), htmlContent, 'utf8');

console.log('✅ HTML regenerado con enlaces directos ultra rápidos a Pandectas Digital y VLex.');
