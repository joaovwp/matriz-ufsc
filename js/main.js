/* Ponto de entrada e inicialização */
pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

const fileInput = document.getElementById('fileInput');
const uploadSection = document.getElementById('uploadSection');
const courseSelectionSection = document.getElementById('courseSelectionSection');
const loadingSection = document.getElementById('loadingSection');
const loadingText = document.getElementById('loadingText');
const progressBar = document.getElementById('progressBar');
const statusEl = document.getElementById('status');
const warnEl = document.getElementById('warnings');

applyTheme(currentTheme);
document.getElementById('themeSelect').addEventListener('change', e => applyTheme(e.target.value));

/* Renderiza lista de cursos disponíveis */
function renderCourseList() {
  const courseListEl = document.getElementById('courseList');
  const courses = getAvailableCourses();
  
  if (Object.keys(courses).length === 0) {
    courseListEl.innerHTML = '<p class="no-courses">Nenhum curso disponível no momento.</p>';
    return;
  }

  let html = '';
  for (const [city, courseArray] of Object.entries(courses)) {
    html += `<div class="city-group">
      <h3>${formatTitleCase(city)}</h3>
      <div class="city-courses">`;
    
    courseArray.forEach(course => {
      const displayName = getCourseDisplayName(course.file);
      const path = getCoursePath(city, course.file);
      html += `<button class="course-card" data-path="${esc(path)}" data-name="${esc(displayName)}" type="button">
        <span class="course-year">${course.year}</span>
        <span class="course-name">${displayName}</span>
      </button>`;
    });
    
    html += `</div></div>`;
  }
  
  courseListEl.innerHTML = html;
}

/* Carrega curso da pasta cursos/ */
async function loadCourseFromPath(path) {
  loadingSection.classList.add('active');
  loadingText.textContent = 'Carregando currículo...';
  progressBar.style.width = '10%';

  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error('Arquivo não encontrado: ' + path);

    const blob = await response.blob();
    const filename = path.split('/').pop();
    const file = new File([blob], filename, { type: 'application/pdf' });
    const courseName = getCourseDisplayName(filename);

    await processPDF(file, path, courseName);
  } catch (err) {
    console.error(err);
    loadingSection.classList.remove('active');
    showCourseSelection();
  }
}

/* Processa arquivo PDF (usado tanto para upload manual quanto para curso da pasta) */
async function processPDF(file, coursePath = null, courseName = null) {
  uploadSection.classList.add('hidden');
  courseSelectionSection.classList.add('hidden');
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
    document.getElementById('prioritySection').classList.remove('hidden');
    document.getElementById('mapSection').scrollIntoView({behavior:'smooth'});

    progressBar.style.width = '100%';

    if (warnings.length) {
      warnEl.textContent = 'Avisos (' + warnings.length + '):\n' + warnings.slice(0, CONFIG.pdf.maxWarnings).join('\n');
    }

    // Exibe nome do curso no header
    const courseNameEl = document.getElementById('currentCourseName');
    if (courseName) {
      courseNameEl.textContent = courseName;
    } else {
      courseNameEl.textContent = file.name.replace(/\.pdf?$/i, '');
    }

    // Salva o caminho do curso se for da pasta cursos/
    if (coursePath) {
      persistSelectedCourse(coursePath);
      document.getElementById('btnChangeCourse').style.display = '';
    } else {
      clearSelectedCourse();
      document.getElementById('btnChangeCourse').style.display = 'none';
    }
  } catch (err) {
    console.error(err);
    loadingSection.classList.remove('active');
    showCourseSelection();
  }
}

/* Mostra tela de seleção de curso */
function showCourseSelection() {
  courseSelectionSection.classList.remove('hidden');
  uploadSection.classList.add('hidden');
  loadingSection.classList.remove('active');
  const mapSection = document.getElementById('mapSection');
  mapSection.classList.add('hidden');
  mapSection.style.display = '';
  const reviewSection = document.getElementById('reviewSection');
  reviewSection.classList.add('hidden');
  reviewSection.style.display = '';
  const asideSection = document.getElementById('asideSection');
  asideSection.classList.add('hidden');
  asideSection.style.display = '';
  const prioritySection = document.getElementById('prioritySection');
  prioritySection.classList.add('hidden');
  prioritySection.style.display = '';
  document.getElementById('btnChangeCourse').style.display = 'none';
  document.getElementById('status').textContent = '';
  document.getElementById('warnings').textContent = '';
  document.getElementById('currentCourseName').textContent = '';
}

/* Inicialização: verifica se há curso salvo */
async function init() {
  renderCourseList();
  setupSidebarSwipe();
  setupArrowPanelSwipe();

  if (selectedCoursePath) {
    const courseInfo = parseSavedCoursePath(selectedCoursePath);
    if (courseInfo && courseExists(courseInfo.city, courseInfo.filename)) {
      await loadCourseFromPath(selectedCoursePath);
    } else {
      clearSelectedCourse();
      showCourseSelection();
    }
  } else {
    showCourseSelection();
  }
}

/* Event listeners */
fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;
  await processPDF(file);
});

document.getElementById('courseList').addEventListener('click', async e => {
  const card = e.target.closest('.course-card');
  if (!card) return;
  const path = card.dataset.path;
  await loadCourseFromPath(path);
});

document.getElementById('btnChangeCourse').addEventListener('click', () => {
  showCourseSelection();
});

document.getElementById('btnArrowToggle').addEventListener('click', () => {
  const panel = document.getElementById('arrowPanel');
  panel.toggleAttribute('open');
});

document.getElementById('arrowBackdrop').addEventListener('click', () => {
  document.getElementById('arrowPanel').removeAttribute('open');
});

init();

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
  clearSelectedCourse();
  document.getElementById('reviewSection').classList.add('hidden');
  document.getElementById('mapSection').classList.add('hidden');
  document.getElementById('asideSection').classList.add('hidden');
  document.getElementById('prioritySection').classList.add('hidden');
  selectedCourseCode = null;
  document.getElementById('infoSidebar').classList.remove('active');
  showCourseSelection();
});

document.getElementById('sidebarClose').addEventListener('click', closeSidebar);
document.getElementById('sidebarExpand').addEventListener('click', () => {
  const sidebar = document.getElementById('infoSidebar');
  if (sidebar.classList.contains('mini')) expandSidebar();
  else if (sidebar.classList.contains('expanded')) collapseSidebar();
});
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

document.getElementById('btnChain').addEventListener('change', e => {
  chainMode = e.target.checked;
  chainFocus = null;
  saveChainMode();
  if (selectedCourseCode) highlightEdgesForNode(selectedCourseCode); else clearEdgeHighlights();
});

document.getElementById('btnClearStatus').addEventListener('click', () => {
  if (!confirm('Limpar todo o progresso marcado?')) return;
  courseStatus = {};
  persistStatus();
  refreshAllStyles();
});



// Floating zoom controls (mobile)
document.getElementById('floatZoomIn')?.addEventListener('click', () => { viewState.scale = Math.min(4, viewState.scale*1.2); applyTransform(); });
document.getElementById('floatZoomOut')?.addEventListener('click', () => { viewState.scale = Math.max(0.05, viewState.scale/1.2); applyTransform(); });
document.getElementById('floatZoomReset')?.addEventListener('click', fitToScreen);

// Toolbar toggle (mobile)
document.getElementById('toolbarToggle')?.addEventListener('click', () => {
  const toolbar = document.getElementById('toolbar');
  const toggle = document.getElementById('toolbarToggle');
  toolbar.classList.toggle('active');
  const isActive = toolbar.classList.contains('active');
  toggle.setAttribute('aria-expanded', isActive);
});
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
document.getElementById('btnChain').checked = chainMode;
