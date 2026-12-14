/* Interações: hover, pan/zoom, exportação */
let hoverTimer = null;
let viewState = {scale:1, tx:0, ty:0};
let moved = false;

function bindHover(root, selector){
  const handle = (e, entering) => {
    const el = e.target.closest(selector);
    if (!el || el.contains(e.relatedTarget)) return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      const code = entering ? el.dataset.code : selectedCourseCode;
      if (code) highlightEdgesForNode(code); else clearEdgeHighlights();
    }, 0);
  };
  root.addEventListener('mouseover', e => handle(e, true));
  root.addEventListener('mouseout', e => handle(e, false));
}

function attachNodeInteractions(){
  const svg = document.querySelector('#svgHolder svg');
  if (svg && !svg.dataset.bound){
    svg.addEventListener('click', (e) => {
      if (moved){
        e.stopPropagation();
        moved = false;
        return;
      }
      const g = e.target.closest('.node');
      if (g) {
        e.stopPropagation();
        const code = g.dataset.code;
        const sidebar = document.getElementById('infoSidebar');
        if (selectedCourseCode === code && sidebar.classList.contains('mini')) expandSidebar();
        else if (selectedCourseCode === code && sidebar.classList.contains('expanded')) collapseSidebar();
        else selectCourse(code);
      } else {
        deselectCourse();
      }
    });

    bindHover(svg, '.node');

    svg.dataset.bound = '1';
  }

  const aside = document.getElementById('asideWrap');
  if (aside && !aside.dataset.bound){
    aside.addEventListener('click', (e) => {
      const c = e.target.closest('.aside-card');
      if (c) {
        e.stopPropagation();
        selectCourse(c.dataset.code);
      }
    });

    bindHover(aside, '.aside-card');

    aside.dataset.bound = '1';
  }

  const priorityContent = document.getElementById('priorityContent');
  if (priorityContent && !priorityContent.dataset.bound){
    priorityContent.addEventListener('click', (e) => {
      const btn = e.target.closest('.priority-item');
      if (btn) {
        e.stopPropagation();
        selectCourse(btn.dataset.code);
      }
    });
    priorityContent.dataset.bound = '1';
  }
}

function chainOf(code, next){
  const seen = new Set(), stack = [code];
  while (stack.length) next(stack.pop()).forEach(c => { if (!seen.has(c)){ seen.add(c); stack.push(c); } });
  return seen;
}

let chainFocus = null; // disciplina inicial isolada pelos botões abaixo do mapa

function resetChains(){
  document.querySelectorAll('#svgHolder path.edge').forEach(e => e.style.removeProperty('stroke'));
  document.getElementById('chainKey').innerHTML = '';
}

/* Botões das cadeias: só altera o mapa quando uma delas é escolhida */
function showChainButtons(){
  const edges = [...document.querySelectorAll('#svgHolder path.edge')];
  const kids = {}, hasParent = new Set();
  edges.forEach(e => { (kids[e.dataset.src] = kids[e.dataset.src] || []).push(e.dataset.tgt); hasParent.add(e.dataset.tgt); });
  const chains = Object.keys(kids).filter(c => !hasParent.has(c))
    .map(root => ({root, set: chainOf(root, c => kids[c] || []).add(root)}))
    .filter(ch => ch.set.size >= 3)
    .sort((a,b) => b.set.size - a.set.size || a.root.localeCompare(b.root));
  const focus = chains.find(ch => ch.root === chainFocus);
  if (focus){
    edges.forEach(edge => {
      if (!focus.set.has(edge.dataset.src)) edge.classList.add('edge-dimmed');
      else {
        edge.parentNode.insertBefore(edge, edge.parentNode.querySelector('.node'));
        // cadeia escolhida: uma cor só do começo ao fim
        if (arrowCfg.colors) edge.style.stroke = originColor(focus.root);
      }
    });
    document.querySelectorAll('#svgHolder .node').forEach(n => n.classList.toggle('off-chain', !focus.set.has(n.dataset.code)));
  }
  // a bolinha repete a cor das setas que saem da disciplina inicial
  document.getElementById('chainKey').innerHTML = chains.map(ch =>
    `<button type="button" class="chip${ch===focus?' on':''}" data-root="${esc(ch.root)}" style="--chip:${originColor(ch.root)}">${arrowCfg.colors?'<i></i>':''}${esc(allCourseMeta[ch.root]?.name || ch.root)} (${ch.set.size})</button>`).join('');
}

document.getElementById('chainKey').addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  chainFocus = chainFocus === chip.dataset.root ? null : chip.dataset.root;
  clearEdgeHighlights();
});

function highlightEdgesForNode(code){
  resetChains();
  const full = chainMode;
  const before = !full ? new Set() : chainOf(code, c => (allCourseMeta[c]?.prereqs || []).filter(p => allCourseMeta[p]));
  const after = !full ? new Set() : chainOf(code, c => Object.keys(allCourseMeta).filter(k => (allCourseMeta[k].prereqs || []).includes(c)));
  document.querySelectorAll('#svgHolder path.edge').forEach(edge => {
    const {src, tgt} = edge.dataset;
    const isBefore = full ? before.has(src) && (tgt === code || before.has(tgt)) : tgt === code;
    const isAfter = full ? after.has(tgt) && (src === code || after.has(src)) : src === code;
    edge.classList.remove('edge-highlight','edge-dimmed','edge-source','edge-target');
    // cadeia com "Cor por disciplina de origem": mantém a cor de cada seta
    if (!isBefore && !isAfter) edge.classList.add('edge-dimmed');
    else if (!(full && arrowCfg.colors)) edge.classList.add(isBefore ? 'edge-target' : 'edge-source');
    if (isBefore || isAfter) edge.parentNode.insertBefore(edge, edge.parentNode.querySelector('.node'));
  });
  document.querySelectorAll('#svgHolder .node').forEach(n => {
    const c = n.dataset.code;
    n.classList.toggle('off-chain', full && c !== code && !before.has(c) && !after.has(c));
  });
}

function clearEdgeHighlights(){
  resetChains();
  document.querySelectorAll('#svgHolder path.edge').forEach(e => e.classList.remove('edge-highlight','edge-dimmed','edge-source','edge-target'));
  document.querySelectorAll('#svgHolder .off-chain').forEach(n => n.classList.remove('off-chain'));
  if (chainMode && !selectedCourseCode) showChainButtons();
}

function setupPanZoom(){
  moved = false;
  const svg = document.querySelector('#svgHolder svg');
  const holder = document.getElementById('svgHolder');
  if (!svg || !holder) return;
  sizeSvg(svg);
  fitToScreen();

  if (holder.dataset.panBound) return;
  holder.dataset.panBound = '1';

  let dragging = false, lastX=0, lastY=0;
  let initialPinchDistance = null;
  let initialScale = 1;
  let initialPinchCenter = null;
  let rafId = null;
  let lastTapTime = 0;
  let lastTapPoint = null;

  function scheduleTransform(){
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      applyTransform();
      rafId = null;
    });
  }

  holder.addEventListener('click', (e) => {
    if (moved){ moved = false; return; }
    if (e.target === holder) deselectCourse();
  });

  holder.addEventListener('wheel', (e) => {
    e.preventDefault();
    const rect = holder.getBoundingClientRect();
    const point = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
    const scaleRatio = viewState.scale;
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.min(4, Math.max(0.05, viewState.scale * delta));
    const actualDelta = newScale / scaleRatio;
    viewState.tx = point.x - (point.x - viewState.tx) * actualDelta;
    viewState.ty = point.y - (point.y - viewState.ty) * actualDelta;
    viewState.scale = newScale;
    applyTransform();
  }, {passive:false});

  holder.addEventListener('mousedown', (e) => { dragging = true; moved=false; lastX=e.clientX; lastY=e.clientY; });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    if (Math.abs(e.clientX-lastX) > 2 || Math.abs(e.clientY-lastY) > 2) moved = true;
    viewState.tx += (e.clientX-lastX);
    viewState.ty += (e.clientY-lastY);
    lastX = e.clientX; lastY = e.clientY;
    scheduleTransform();
  });
  window.addEventListener('mouseup', () => dragging=false);

  holder.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      dragging = true;
      moved = false;
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      initialPinchDistance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      initialScale = viewState.scale;
      initialPinchCenter = {
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2
      };
    }
  }, {passive:true});

  holder.addEventListener('touchmove', (e) => {
    e.preventDefault();
    if (e.touches.length === 1 && dragging) {
      const dx = e.touches[0].clientX - lastX;
      const dy = e.touches[0].clientY - lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) moved = true;
      viewState.tx += dx * arrowCfg.speed/100;
      viewState.ty += dy * arrowCfg.speed/100;
      holder.classList.add('moving');
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
      applyTransform();
    } else if (e.touches.length === 2 && initialPinchDistance && initialPinchCenter) {
      const currentDistance = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const scaleRatio = currentDistance / initialPinchDistance;
      const newScale = Math.min(4, Math.max(0.05, initialScale * scaleRatio));
      const actualDelta = newScale / viewState.scale;

      const rect = holder.getBoundingClientRect();
      const point = {
        x: initialPinchCenter.x - rect.left,
        y: initialPinchCenter.y - rect.top
      };

      viewState.tx = point.x - (point.x - viewState.tx) * actualDelta;
      viewState.ty = point.y - (point.y - viewState.ty) * actualDelta;
      viewState.scale = newScale;
      applyTransform();
    }
  }, {passive:false});

  holder.addEventListener('touchend', (e) => {
    if (e.touches.length === 0) {
      const now = Date.now();
      const touch = e.changedTouches[0];
      const dx = Math.abs(touch.clientX - lastX);
      const dy = Math.abs(touch.clientY - lastY);

      if (!moved && dx < 10 && dy < 10 && lastTapTime && now - lastTapTime < 300) {
        const rect = holder.getBoundingClientRect();
        const point = {
          x: touch.clientX - rect.left,
          y: touch.clientY - rect.top
        };
        const scaleRatio = viewState.scale;
        const delta = viewState.scale >= 2 ? 0.5 : 1.5;
        const newScale = Math.min(4, Math.max(0.05, viewState.scale * delta));
        const actualDelta = newScale / scaleRatio;
        viewState.tx = point.x - (point.x - viewState.tx) * actualDelta;
        viewState.ty = point.y - (point.y - viewState.ty) * actualDelta;
        viewState.scale = newScale;
        applyTransform();
        lastTapTime = 0;
        lastTapPoint = null;
      } else {
        lastTapTime = now;
        lastTapPoint = {x: touch.clientX, y: touch.clientY};
      }

      dragging = false;
      initialPinchDistance = null;
      initialPinchCenter = null;
      holder.classList.remove('moving');
    } else if (e.touches.length === 1) {
      lastX = e.touches[0].clientX; lastY = e.touches[0].clientY;
      initialPinchDistance = null;
    }
  });
}

function sizeSvg(svg){
  const bb = svg.getBBox(), m = 40;
  if (bb.width) svg.setAttribute('viewBox', `${bb.x-m} ${bb.y-m} ${bb.width+2*m} ${bb.height+2*m}`);
  svg.style.width = svg.viewBox.baseVal.width+'px';
  svg.style.height = svg.viewBox.baseVal.height+'px';
}

function applyTransform(){
  const svg = document.querySelector('#svgHolder svg');
  if (!svg) return;
  svg.style.transform = `translate3d(${viewState.tx}px, ${viewState.ty}px, 0) scale(${viewState.scale})`;
  svg.style.transformOrigin = '0 0';
}

function fitToScreen(){
  const svg = document.querySelector('#svgHolder svg');
  const holder = document.getElementById('svgHolder');
  if (!svg || !holder) return;

  const svgRect = holder.getBoundingClientRect();
  const viewBox = svg.viewBox.baseVal;

  const scaleX = svgRect.width / viewBox.width;
  const scaleY = svgRect.height / viewBox.height;
  const newScale = Math.min(scaleX, scaleY, 4);

  const tx = (svgRect.width - viewBox.width * newScale) / 2;
  const ty = (svgRect.height - viewBox.height * newScale) / 2;

  viewState = {scale: newScale, tx, ty};
  applyTransform();
}

function mapToCanvas(){
  const svg = document.querySelector('#svgHolder svg');
  if (!svg) return Promise.reject(new Error('sem mapa'));
  deselectCourse();
  const bb = svg.getBBox(), m = 40;
  const w = Math.ceil(bb.width + 2*m), h = Math.ceil(bb.height + 2*m);
  const clone = svg.cloneNode(true);
  const src = svg.querySelectorAll('*'), dst = clone.querySelectorAll('*');
  const props = ['fill','stroke','stroke-width','stroke-dasharray','opacity','font-family','font-size','font-weight','text-anchor'];
  src.forEach((el,i) => {
    const cs = getComputedStyle(el);
    props.forEach(p => dst[i].style.setProperty(p, cs.getPropertyValue(p)));
  });
  clone.removeAttribute('style');
  clone.setAttribute('viewBox', `${bb.x-m} ${bb.y-m} ${w} ${h}`);
  clone.setAttribute('width', w); clone.setAttribute('height', h);
  const bg = getComputedStyle(document.getElementById('svgHolder')).backgroundColor;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(3, Math.sqrt(14e6/(w*h)));
      const c = document.createElement('canvas');
      c.width = w*k; c.height = h*k;
      const g = c.getContext('2d');
      g.fillStyle = bg; g.fillRect(0,0,c.width,c.height);
      g.drawImage(img,0,0,c.width,c.height);
      ok(c);
    };
    img.onerror = fail;
    img.src = url;
  });
}

const exportFail = () => alert('Não foi possível gerar o arquivo do mapa.');

/* Controles de setas */
const SLIDERS = [
  ['lane','Separação entre setas verticais',4,30],
  ['gutter','Espaço entre fases',60,320],
  ['rowGap','Espaço entre disciplinas',12,90],
  ['ports','Separar pontas nas caixas (%)',0,100],
  ['jitter','Desvio aleatório',0,30],
  ['radius','Cantos arredondados',0,20],
  ['width','Espessura das setas',1,6],
  ['head','Tamanho da ponta',6,18],
  ['alpha','Opacidade das setas (%)',15,100],
  ['speed','Velocidade do arraste no toque (%)',100,300]
];
const GROUPS = {'Espaçamento':['gutter','rowGap','lane'], 'Traçado':['ports','radius','jitter'], 'Visual e toque':['width','head','alpha','speed']};
let arrowTab = 'Espaçamento';
let redrawId = null;

function buildArrowPanel(){
  document.getElementById('arrowTabs').innerHTML = Object.keys(GROUPS).map(g => `<button type="button" class="btn${g===arrowTab?' on':''}" data-g="${g}">${g}</button>`).join('');
  document.getElementById('arrowCtrls').innerHTML = GROUPS[arrowTab].map(key => {
    const [k,l,a,b] = SLIDERS.find(x => x[0] === key);
    return `<label><span>${l}</span><b id="v-${k}">${arrowCfg[k]}</b><input type="range" data-k="${k}" min="${a}" max="${b}" step="${k==='width'?0.5:1}" value="${arrowCfg[k]}"></label>`;
  }).join('');
  document.getElementById('arrowColors').checked = arrowCfg.colors;
}

function redraw(){
  saveArrows();
  if (redrawId) return;
  redrawId = requestAnimationFrame(() => {
    redrawId = null;
    const svg = document.querySelector('#svgHolder svg');
    if (!svg || !lastMain) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = renderSVG(buildLayout(lastMain));
    const next = tmp.querySelector('svg');
    svg.innerHTML = next.innerHTML;
    svg.setAttribute('viewBox', next.getAttribute('viewBox'));
    sizeSvg(svg);
    if (selectedCourseCode) highlightEdgesForNode(selectedCourseCode); else clearEdgeHighlights();
  });
}

function setupArrowPanelSwipe(){
  const arrowPanel = document.getElementById('arrowPanel');
  if (!arrowPanel || arrowPanel.dataset.swipeBound) return;
  arrowPanel.dataset.swipeBound = '1';

  let startY = 0, currentY = 0;
  const threshold = 60;

  arrowPanel.addEventListener('touchstart', (e) => {
    startY = e.touches[0].clientY;
    currentY = startY;
  }, {passive:false});

  arrowPanel.addEventListener('touchmove', (e) => {
    currentY = e.touches[0].clientY;
    const dy = currentY - startY;
    if (dy > 5) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, {passive:false});

  arrowPanel.addEventListener('touchend', () => {
    if (currentY - startY > threshold) {
      arrowPanel.removeAttribute('open');
    }
    startY = 0;
    currentY = 0;
  });
}