/* Manipulação do DOM - tabela de revisão, sidebar, cards */
let phaseMeta = {};
let courseList = [];
let rowSeq = 0;
let allCourseMeta = {};
let selectedCourseCode = null;
let lastMain = null;
let equivalentsMap = {};

function esc(s){
  return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function phaseOptionsHTML(selectedKey){
  const keys = Object.keys(phaseMeta).sort((a,b)=>phaseMeta[a].order-phaseMeta[b].order);
  return keys.map(k => `<option value="${k}" ${k===selectedKey?'selected':''}>${esc(phaseMeta[k].label)}</option>`).join('');
}

function buildReviewTable(){
  const body = document.getElementById('reviewBody');
  body.innerHTML = '';
  const sorted = [...courseList].sort((a,b)=>{
    const oa = phaseMeta[a.phaseKey] ? phaseMeta[a.phaseKey].order : 999999;
    const ob = phaseMeta[b.phaseKey] ? phaseMeta[b.phaseKey].order : 999999;
    return oa - ob;
  });
  sorted.forEach(c => body.appendChild(buildRow(c)));
  updateCountInfo();
}

function buildRow(c){
  const tr = document.createElement('tr');
  tr.dataset.id = c.id;
  tr.innerHTML = `
    <td><select class="f-phase">${phaseOptionsHTML(c.phaseKey)}</select></td>
    <td><input class="f-code" value="${esc(c.code)}"></td>
    <td><input class="f-name" value="${esc(c.name)}"></td>
    <td><select class="f-tipo">${['Ob','Op','Es','Ex'].map(t=>`<option ${t===c.tipo?'selected':''}>${t}</option>`).join('')}</select></td>
    <td><input class="f-ha small" value="${esc(c.ha||'')}"></td>
    <td><input class="f-prereq" value="${esc((c.prereqs||[]).join(', '))}"></td>
    <td><button type="button" class="btn btn-danger btn-del">×</button></td>
  `;
  tr.querySelector('.btn-del').addEventListener('click', () => { tr.remove(); updateCountInfo(); });
  return tr;
}

function updateCountInfo(){
  document.getElementById('countInfo').textContent = document.getElementById('reviewBody').children.length + ' disciplina(s) na tabela.';
}

function readCoursesFromTable(){
  const rows = Array.from(document.querySelectorAll('#reviewBody tr'));
  const courses = [];
  rows.forEach(tr => {
    const phaseKey = tr.querySelector('.f-phase').value;
    const code = tr.querySelector('.f-code').value.trim();
    const name = tr.querySelector('.f-name').value.trim();
    const tipo = tr.querySelector('.f-tipo').value;
    const ha = tr.querySelector('.f-ha').value.trim();
    const prereqs = tr.querySelector('.f-prereq').value.split(',').map(s=>s.trim()).filter(Boolean);
    if (!code) return;
    const equivalents = equivalentsMap[code] || [];
    courses.push({phaseKey, code, name: name || code, tipo, ha, ementa: '', prereqs, equivalents});
  });
  return courses;
}

function renderAside(asideCourses){
  const wrap = document.getElementById('asideWrap');
  wrap.innerHTML = '';
  const groups = {};
  asideCourses.forEach(c => { (groups[c.phaseKey] = groups[c.phaseKey] || []).push(c); });

  Object.keys(groups).sort((a,b)=> (phaseMeta[a]?phaseMeta[a].order:999)-(phaseMeta[b]?phaseMeta[b].order:999)).forEach(key => {
    const label = (phaseMeta[key]&&phaseMeta[key].label) || key;
    const groupEl = document.createElement('div');
    groupEl.className = 'aside-group';
    const haSum = groups[key].reduce((s,c)=> s + (parseInt(c.ha)||0), 0);
    groupEl.innerHTML = `<h3>${esc(label)}${haSum?(' ('+haSum+' h/a)'):''}</h3><div class="aside-grid"></div>`;
    const grid = groupEl.querySelector('.aside-grid');

    groups[key].forEach(c => {
      const color = colorFor(c.code);
      const elective = c.tipo === 'Op' ? ' elective' : '';
      const stCls = statusClassFor(c.code);
      const selected = selectedCourseCode === c.code ? ' selected' : '';

      const card = document.createElement('div');
      card.className = `aside-card ${stCls}${elective}${selected}`;
      card.id = 'aside-' + c.code;
      card.dataset.code = c.code;
      card.style.setProperty('--course-color', color);
      card.title = c.code + ' — ' + c.name + (c.prereqs.length? ('\nPré-requisitos: '+c.prereqs.join(', ')) : '');
      card.innerHTML = `<div class="code">${esc(c.code)}</div><div class="name">${esc(c.name)}</div><div class="meta">${esc(c.tipo)}${c.ha?(' • '+esc(c.ha)+'h/a'):''}</div>`;
      grid.appendChild(card);
    });
    wrap.appendChild(groupEl);
  });
}

function selectCourse(code){
  selectedCourseCode = code;
  const meta = allCourseMeta[code];
  if (!meta) return;

  document.getElementById('panelCode').textContent = code;
  document.getElementById('panelName').textContent = meta.name;
  document.getElementById('panelPhase').textContent = phaseMeta[meta.phaseKey]?.label || '-';
  document.getElementById('panelHA').textContent = meta.ha ? meta.ha + ' h/a' : '-';
  document.getElementById('panelType').textContent = meta.tipo || '-';
  document.getElementById('panelEmenta').textContent = meta.ementa || '-';
  document.getElementById('panelEmenta').classList.toggle('missing', !meta.ementa);

  const prereqContainer = document.getElementById('panelPrereqs');
  if (!meta.prereqs || !meta.prereqs.length){
    prereqContainer.innerHTML = '<span style="color:var(--text-muted)">Nenhum pré-requisito</span>';
  } else {
    prereqContainer.innerHTML = meta.prereqs.map(p => {
      const met = courseStatus[p] === 'completo';
      const exists = allCourseMeta[p];
      const cls = met ? 'met' : (exists ? 'missing' : '');
      const label = exists ? p : p + ' (não encontrada)';
      return `<span class="prereq-tag ${cls}">${esc(label)}</span>`;
    }).join('');
  }

  const equivContainer = document.getElementById('panelEquivalents');
  if (!meta.equivalents || !meta.equivalents.length){
    equivContainer.innerHTML = '<span style="color:var(--text-muted)">Nenhuma equivalência</span>';
  } else {
    equivContainer.innerHTML = meta.equivalents.map(e =>
      `<span class="prereq-tag">${esc(e)}</span>`
    ).join('');
  }

  const currentStatus = courseStatus[code] || '';
  document.querySelectorAll('.status-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.status === currentStatus);
  });

  refreshAllStyles();
  const sidebar = document.getElementById('infoSidebar');
  const mobile = window.matchMedia('(max-width: 768px)').matches;
  sidebar.classList.add('active');
  sidebar.classList.toggle('mini', mobile);
  sidebar.classList.remove('expanded');
  document.getElementById('sidebarBackdrop').classList.toggle('active', !mobile);
  document.body.classList.toggle('sidebar-open', !mobile);
  highlightEdgesForNode(code, true);
}

function expandSidebar(){
  const sidebar = document.getElementById('infoSidebar');
  if (!sidebar.classList.contains('mini')) return;
  sidebar.classList.remove('mini');
  sidebar.classList.add('expanded');
  document.getElementById('sidebarBackdrop').classList.add('active');
  document.body.classList.add('sidebar-open');
}

function collapseSidebar(){
  const sidebar = document.getElementById('infoSidebar');
  if (!sidebar.classList.contains('expanded')) return;
  sidebar.classList.add('mini');
  sidebar.classList.remove('expanded');
  document.getElementById('sidebarBackdrop').classList.remove('active');
  document.body.classList.remove('sidebar-open');
}

function closeSidebar(){
  const sidebar = document.getElementById('infoSidebar');
  sidebar.classList.remove('active', 'mini', 'expanded');
  document.getElementById('sidebarBackdrop').classList.remove('active');
  document.body.classList.remove('sidebar-open');
}

function setupSidebarSwipe(){
  const sidebar = document.getElementById('infoSidebar');
  if (!sidebar || sidebar.dataset.swipeBound) return;
  sidebar.dataset.swipeBound = '1';

  let startY = 0, currentY = 0;
  const threshold = 60;

  sidebar.addEventListener('touchstart', (e) => {
    startY = e.touches[0].clientY;
    currentY = startY;
    e.stopPropagation();
  }, {passive:true});

  sidebar.addEventListener('touchmove', (e) => {
    currentY = e.touches[0].clientY;
    const dy = currentY - startY;
    if (Math.abs(dy) > 5) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, {passive:false});

  sidebar.addEventListener('touchend', () => {
    const dy = currentY - startY;
    if (sidebar.classList.contains('mini') && dy < -threshold) {
      expandSidebar();
    } else if (sidebar.classList.contains('expanded') && dy > threshold) {
      if (dy > threshold * 2) closeSidebar();
      else collapseSidebar();
    } else if (sidebar.classList.contains('mini') && dy > threshold) {
      closeSidebar();
    }
    startY = 0;
    currentY = 0;
  });

  sidebar.addEventListener('click', (e) => {
    if (!sidebar.classList.contains('mini')) return;
    if (e.target.closest('button, a, input, label')) return;
    expandSidebar();
  });
}

function deselectCourse(){
  clearTimeout(hoverTimer);
  selectedCourseCode = null;
  closeSidebar();
  clearEdgeHighlights();
  refreshAllStyles();
}

function refreshAllStyles(){
  Object.keys(allCourseMeta).forEach(code => {
    const cls = statusClassFor(code);
    const elective = allCourseMeta[code].tipo === 'Op' ? ' elective' : '';
    const selected = selectedCourseCode === code ? ' selected' : '';

    const nodeEl = document.getElementById('node-'+code);
    if (nodeEl) nodeEl.setAttribute('class', `node ${cls}${elective}${selected}`);

    const cardEl = document.getElementById('aside-'+code);
    if (cardEl) cardEl.className = `aside-card ${cls}${elective}${selected}`;
  });
  if (selectedCourseCode) highlightEdgesForNode(selectedCourseCode); else clearEdgeHighlights();
  updateProgressBox();
}

function regenerateMap(){
  const courses = readCoursesFromTable();
  if (!courses.length){ alert('Nenhuma disciplina na tabela.'); return; }

  Object.keys(PREFIX_COLORS).forEach(k=>delete PREFIX_COLORS[k]);

  const mainCourses = courses.filter(c => {
    const isAsidePhase = phaseMeta[c.phaseKey] && phaseMeta[c.phaseKey].order >= 9000;
    const isOptative = c.tipo === 'Op';
    return !isAsidePhase && !isOptative;
  });
  const asideCourses = courses.filter(c => {
    const isAsidePhase = phaseMeta[c.phaseKey] && phaseMeta[c.phaseKey].order >= 9000;
    const isOptative = c.tipo === 'Op';
    return isAsidePhase || isOptative;
  });

  allCourseMeta = {};
  courses.forEach(c => {
    allCourseMeta[c.code] = {
      name:c.name,
      tipo:c.tipo,
      prereqs:c.prereqs,
      ha:c.ha,
      ementa:c.ementa,
      equivalents:c.equivalents||[],
      phaseKey: c.phaseKey
    };
  });

  lastMain = mainCourses;
  const layout = buildLayout(mainCourses);
  document.getElementById('svgHolder').innerHTML = renderSVG(layout);
  buildLegend();
  updateProgressBox();

  if (layout.missing.length){
    warnEl.textContent = 'Códigos de pré-requisito referenciados mas não encontrados: ' + layout.missing.join(', ');
  }

  renderAside(asideCourses);

  document.getElementById('mapSection').classList.remove('hidden');
  const asideSection = document.getElementById('asideSection');
  asideSection.classList.remove('hidden');
  asideSection.style.display = asideCourses.length ? 'block' : 'none';
  setupPanZoom();
  attachNodeInteractions();
  if (selectedCourseCode) highlightEdgesForNode(selectedCourseCode); else clearEdgeHighlights();
}
