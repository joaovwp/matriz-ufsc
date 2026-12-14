/* Ponto de entrada e inicialização */
pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const fileInput = document.getElementById('fileInput');
const uploadSection = document.getElementById('uploadSection');
const loadingSection = document.getElementById('loadingSection');
const loadingText = document.getElementById('loadingText');
const progressBar = document.getElementById('progressBar');
const statusEl = document.getElementById('status');
const warnEl = document.getElementById('warnings');

applyTheme(currentTheme);
document.getElementById('themeSelect').addEventListener('change', e => applyTheme(e.target.value));

fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;

  uploadSection.classList.add('hidden');
  loadingSection.classList.add('active');
  loadingText.textContent = 'Lendo PDF...';
  progressBar.style.width = '20%';

  try {
    const lines = await extractLines(file);
    loadingText.textContent = 'Interpretando estrutura do currículo...';
    progressBar.style.width = '50%';

    const {phases, warnings} = parseCurriculo(lines);

    phaseMeta = {};
    courseList = [];
    rowSeq = 0;

    Object.keys(phases).forEach(key => {
      const ph = phases[key];
      phaseMeta[key] = {label: ph.label, order: ph.order};
      ph.courses.forEach(c => {
        if (c.equivalents && c.equivalents.length) {
          equivalentsMap[c.code] = c.equivalents;
        }
        courseList.push({
          id: 'r'+(++rowSeq),
          phaseKey: key,
          code:c.code,
          name:c.name,
          tipo:c.tipo,
          ha:c.ha||'',
          ementa:c.ementa||'',
          prereqs:c.prereqs,
          equivalents:c.equivalents||[]
        });
      });
    });

    loadingText.textContent = 'Gerando mapa...';
    progressBar.style.width = '80%';

    buildReviewTable();
    document.getElementById('reviewSection').classList.remove('hidden');
    regenerateMap();

    loadingSection.classList.remove('active');
    document.getElementById('mapSection').classList.remove('hidden');
    document.getElementById('mapSection').scrollIntoView({behavior:'smooth'});

    progressBar.style.width = '100%';

    statusEl.textContent = `Mapa gerado: ${courseList.length} disciplinas em ${Object.keys(phaseMeta).length} grupos.`;

    if (warnings.length) {
      warnEl.textContent = 'Avisos (' + warnings.length + '):\n' + warnings.slice(0, CONFIG.pdf.maxWarnings).join('\n');
    }
  } catch (err) {
    console.error(err);
    loadingSection.classList.remove('active');
    uploadSection.classList.remove('hidden');
    statusEl.textContent = 'Erro ao processar o PDF: ' + err.message;
  }
});

document.getElementById('btnAddRow').addEventListener('click', () => {
  const firstKey = Object.keys(phaseMeta)[0] || 'F1';
  if (!phaseMeta[firstKey]) phaseMeta[firstKey] = {label:'1ª Fase', order:1};
  const c = {id:'r'+(++rowSeq), phaseKey:firstKey, code:'NOVO'+rowSeq, name:'Nova disciplina', tipo:'Ob', ha:'', ementa:'', prereqs:[], equivalents:[]};
  document.getElementById('reviewBody').appendChild(buildRow(c));
  updateCountInfo();
});

document.getElementById('btnGenerate').addEventListener('click', regenerateMap);

document.getElementById('btnClearData')?.addEventListener('click', () => {
  if (!confirm('Limpar todos os dados salvos (progresso, disciplinas, etc)?')) return;
  clearStatus();
  localStorage.removeItem('unipathStatus');
  statusEl.textContent = 'Dados limpos. Carregue um PDF novamente.';
  document.getElementById('reviewSection').classList.add('hidden');
  document.getElementById('mapSection').classList.add('hidden');
  document.getElementById('asideSection').classList.add('hidden');
  selectedCourseCode = null;
  document.getElementById('infoSidebar').classList.remove('active');
  uploadSection.classList.remove('hidden');
});

document.getElementById('sidebarClose').addEventListener('click', closeSidebar);
document.getElementById('sidebarBackdrop').addEventListener('click', closeSidebar);

document.querySelectorAll('.status-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (!selectedCourseCode) return;
    const newStatus = btn.dataset.status;
    if (newStatus === ''){
      delete courseStatus[selectedCourseCode];
    } else {
      courseStatus[selectedCourseCode] = newStatus;
    }
    persistStatus();
    refreshAllStyles();
    document.querySelectorAll('.status-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.status === newStatus);
    });
  });
});

document.getElementById('btnChain').addEventListener('click', e => {
  chainMode = !chainMode;
  chainFocus = null;
  e.currentTarget.classList.toggle('on', chainMode);
  e.currentTarget.setAttribute('aria-pressed', chainMode);
  if (selectedCourseCode) highlightEdgesForNode(selectedCourseCode); else clearEdgeHighlights();
});

document.getElementById('btnClearStatus').addEventListener('click', () => {
  if (!confirm('Limpar todo o progresso marcado?')) return;
  courseStatus = {};
  persistStatus();
  refreshAllStyles();
});

document.getElementById('btnZoomIn').addEventListener('click', () => { viewState.scale = Math.min(4, viewState.scale*1.2); applyTransform(); });
document.getElementById('btnZoomOut').addEventListener('click', () => { viewState.scale = Math.max(0.05, viewState.scale/1.2); applyTransform(); });
document.getElementById('btnZoomReset').addEventListener('click', () => { viewState = {scale:1,tx:0,ty:0}; applyTransform(); });
document.getElementById('btnFitToScreen').addEventListener('click', fitToScreen);
window.addEventListener('orientationchange', () => setTimeout(fitToScreen, 300));

document.body.append(document.getElementById('sidebarBackdrop'), document.getElementById('infoSidebar'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') deselectCourse(); });

document.getElementById('arrowTabs').addEventListener('click', e => {
  if (e.target.dataset.g){ arrowTab = e.target.dataset.g; buildArrowPanel(); }
});

document.getElementById('arrowCtrls').addEventListener('input', e => {
  const k = e.target.dataset.k;
  arrowCfg[k] = +e.target.value;
  document.getElementById('v-'+k).textContent = e.target.value;
  if (k !== 'speed') redraw(); else saveArrows();
});

document.getElementById('arrowColors').addEventListener('change', e => { arrowCfg.colors = e.target.checked; redraw(); });
document.getElementById('btnSeed').addEventListener('click', () => {
  arrowCfg.seed++;
  let v; do { v = 4 + Math.floor(Math.random()*23); } while (v === arrowCfg.jitter);
  arrowCfg.jitter = v;
  arrowTab = 'Traçado';
  buildArrowPanel(); redraw();
});
document.getElementById('btnArrowReset').addEventListener('click', () => { arrowCfg = {...ARROW_DEF}; buildArrowPanel(); redraw(); });

document.getElementById('btnPNG').addEventListener('click', () => mapToCanvas().then(c => c.toBlob(b => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = 'mapa-curriculo.png'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
})).catch(exportFail));

document.getElementById('btnPDF').addEventListener('click', () => mapToCanvas().then(c => {
  const w = c.width/2, h = c.height/2;
  const pdf = new jspdf.jsPDF({orientation: w > h ? 'l' : 'p', unit:'pt', format:[w, h]});
  pdf.addImage(c.toDataURL('image/png'), 'PNG', 0, 0, w, h);
  pdf.save('mapa-curriculo.pdf');
}).catch(exportFail));

buildArrowPanel();
