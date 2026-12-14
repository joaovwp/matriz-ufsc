/* Layout e renderização do grafo SVG */
const PREFIX_COLORS = {};

function colorFor(code){
  const prefix = code.replace(/\d.*/,'').replace(/_.*/,'') || 'OPT';
  if (!PREFIX_COLORS[prefix]) {
    PREFIX_COLORS[prefix] = CONFIG.colors.palette[Object.keys(PREFIX_COLORS).length % CONFIG.colors.palette.length];
  }
  return PREFIX_COLORS[prefix];
}

function wrapText(str, maxChars){
  const words = String(str||'').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  words.forEach(w => {
    if ((cur + ' ' + w).trim().length > maxChars && cur){
      lines.push(cur.trim());
      cur = w;
    }
    else cur = (cur ? cur + ' ' : '') + w;
  });
  if (cur) lines.push(cur.trim());
  return lines.length ? lines : [''];
}

function assignLanes(items){
  function overlap(occupied, it){ return !(it.hi <= occupied.lo || it.lo >= occupied.hi); }
  const sorted = [...items].sort((a,b)=> (a.hi-a.lo) - (b.hi-b.lo));
  const laneEnds = [];
  sorted.forEach(it => {
    let lane = 0;
    while (laneEnds[lane] !== undefined && overlap(laneEnds[lane], it)) lane++;
    laneEnds[lane] = {lo: Math.min(laneEnds[lane]?laneEnds[lane].lo:it.lo, it.lo), hi: Math.max(laneEnds[lane]?laneEnds[lane].hi:it.hi, it.hi)};
    it.lane = lane;
  });
  return sorted.length ? Math.max(...sorted.map(s=>s.lane))+1 : 0;
}

function rnd(a,b){
  const x = Math.sin(a*127.1 + b*311.7 + arrowCfg.seed*74.7)*43758.5453;
  return (x-Math.floor(x))*2-1;
}

function roundPath(p,r){
  p = p.filter((q,i) => !i || q[0]!==p[i-1][0] || q[1]!==p[i-1][1]);
  let d = 'M'+p[0];
  for (let i=1; i<p.length-1; i++){
    const [a,b,c] = [p[i-1],p[i],p[i+1]];
    const l1 = Math.hypot(b[0]-a[0],b[1]-a[1]), l2 = Math.hypot(c[0]-b[0],c[1]-b[1]);
    const k = Math.min(r, l1/2, l2/2);
    d += ` L${b[0]+(a[0]-b[0])*k/l1},${b[1]+(a[1]-b[1])*k/l1} Q${b} ${b[0]+(c[0]-b[0])*k/l2},${b[1]+(c[1]-b[1])*k/l2}`;
  }
  return d+' L'+p[p.length-1];
}

function buildLayout(mainCourses){
  CONFIG.map.colSpacing = CONFIG.map.nodeWidth + arrowCfg.gutter;
  CONFIG.map.rowGap = arrowCfg.rowGap;
  const byPhase = {};
  mainCourses.forEach(c => { (byPhase[c.phaseKey] = byPhase[c.phaseKey] || []).push(c); });
  const colOrder = Object.keys(byPhase).sort((a,b)=> (phaseMeta[a]?phaseMeta[a].order:999) - (phaseMeta[b]?phaseMeta[b].order:999));
  const colIndex = {};
  colOrder.forEach((k,i)=> colIndex[k]=i);

  const nodeMeta = {};
  const columnNodes = {};

  colOrder.forEach((k,ci) => {
    columnNodes[ci] = [];
    (byPhase[k]||[]).forEach(c => {
      const lines = wrapText(c.name, 28);
      const h = CONFIG.map.basePad + lines.length*CONFIG.map.lineHeight;
      nodeMeta[c.code] = {isDummy:false, col:ci, lines, height:h, course:c};
      columnNodes[ci].push(c.code);
    });
  });

  const codeToCol = {};
  Object.keys(nodeMeta).forEach(c => codeToCol[c] = nodeMeta[c].col);
  const missing = new Set();
  const origEdges = [];
  const hops = [];
  let dummySeq = 0;

  mainCourses.forEach(c => {
    (c.prereqs||[]).forEach(p => {
      if (!(p in codeToCol)){ missing.add(p); return; }
      const sCol = codeToCol[p], tCol = codeToCol[c.code];
      if (tCol <= sCol) return;

      const id = origEdges.length;
      origEdges.push({id, src:p, tgt:c.code});

      if (tCol - sCol === 1){
        hops.push({from:p, to:c.code, origId:id});
      } else {
        let prev = p;
        for (let col = sCol+1; col < tCol; col++){
          const dId = '__d'+(dummySeq++);
          nodeMeta[dId] = {isDummy:true, col, height:8};
          columnNodes[col].push(dId);
          hops.push({from:prev, to:dId, origId:id});
          prev = dId;
        }
        hops.push({from:prev, to:c.code, origId:id});
      }
    });
  });

  const leftN = {}, rightN = {};
  hops.forEach(h => {
    (rightN[h.from] = rightN[h.from] || []).push(h.to);
    (leftN[h.to] = leftN[h.to] || []).push(h.from);
  });
  const maxCol = colOrder.length - 1;
  const indexMap = arr => { const m={}; arr.forEach((id,i)=>m[id]=i); return m; };
  const meanOf = arr => arr.reduce((a,b)=>a+b,0) / arr.length;

  for (let iter = 0; iter < CONFIG.layout.barycenterIterations; iter++){
    if (iter % 2 === 0){
      for (let c = 1; c <= maxCol; c++){
        const prevIdx = indexMap(columnNodes[c-1]);
        const arr = columnNodes[c];
        const bary = arr.map((id,i) => {
          const ns = leftN[id];
          return ns && ns.length ? meanOf(ns.map(n => prevIdx[n] !== undefined ? prevIdx[n] : 0)) : i;
        });
        columnNodes[c] = arr.map((id,i)=>i).sort((a,b)=> bary[a]-bary[b] || a-b).map(i=>arr[i]);
      }
    } else {
      for (let c = maxCol-1; c >= 0; c--){
        const nextIdx = indexMap(columnNodes[c+1]);
        const arr = columnNodes[c];
        const bary = arr.map((id,i) => {
          const ns = rightN[id];
          return ns && ns.length ? meanOf(ns.map(n => nextIdx[n] !== undefined ? nextIdx[n] : 0)) : i;
        });
        columnNodes[c] = arr.map((id,i)=>i).sort((a,b)=> bary[a]-bary[b] || a-b).map(i=>arr[i]);
      }
    }
  }

  const pos = {};
  colOrder.forEach((k,ci) => {
    let y = CONFIG.map.topMargin;
    columnNodes[ci].forEach(id => {
      const meta = nodeMeta[id];
      pos[id] = {
        x: ci*CONFIG.map.colSpacing,
        y,
        w: CONFIG.map.nodeWidth,
        h: meta.height,
        col: ci,
        isDummy: meta.isDummy,
        meta
      };
      y += meta.height + (meta.isDummy ? CONFIG.map.dummyGap : CONFIG.map.rowGap);
    });
  });

  const byGutter = {};
  hops.forEach(h => {
    const c = pos[h.from].col;
    const fy = pos[h.from].y + pos[h.from].h/2, ty = pos[h.to].y + pos[h.to].h/2;
    (byGutter[c] = byGutter[c] || []).push({h, lo:Math.min(fy,ty), hi:Math.max(fy,ty)});
  });
  Object.values(byGutter).forEach(items => {
    assignLanes(items);
    items.forEach(it => { it.h.lane = it.lane; it.h.maxLane = Math.max(...items.map(i=>i.lane)); });
  });

  const hopsByOrig = {};
  hops.forEach(h => { (hopsByOrig[h.origId] = hopsByOrig[h.origId] || []).push(h); });

  return {pos, colOrder, colIndex, origEdges, hopsByOrig, missing:[...missing]};
}

function unlocked(code){
  const meta = allCourseMeta[code];
  if (!meta) return true;
  if (!meta.prereqs || !meta.prereqs.length) return true;
  return meta.prereqs.every(p => !allCourseMeta[p] || courseStatus[p] === 'completo');
}

function statusClassFor(code){
  const st = courseStatus[code];
  if (st === 'completo') return 'status-completo';
  if (st === 'cursando') return 'status-cursando';
  return unlocked(code) ? 'status-unlocked' : 'status-locked';
}

function buildEdgePath(chain, pos, id, outOff, inOff){
  const points = [], gutter = arrowCfg.gutter;
  const midY = k => pos[k].y + pos[k].h/2 + (pos[k].isDummy ? rnd(id, pos[k].col)*arrowCfg.jitter : 0);
  let cy;
  chain.forEach((h, i) => {
    const from = pos[h.from], to = pos[h.to], last = i === chain.length-1;
    if (!i){ cy = midY(h.from) + outOff; points.push([from.x+from.w, cy]); }
    const ty = midY(h.to) + (last ? inOff : 0);
    const step = Math.min(arrowCfg.lane, (gutter-24)/Math.max(1, h.maxLane));
    let x = from.x + from.w + 10 + (h.lane||0)*step + rnd(id, i+50)*arrowCfg.jitter;
    x = Math.max(from.x+from.w+6, Math.min(x, from.x+from.w+gutter-12));
    points.push([x,cy], [x,ty], [last ? to.x-5 : to.x+to.w, ty]);
    cy = ty;
  });
  return roundPath(points, arrowCfg.radius);
}

/* Uma cor por cadeia: cada disciplina herda a cor da disciplina inicial */
const CHAIN_COLORS = ['#e11d48','#2563eb','#16a34a','#f97316','#9333ea','#06b6d4','#eab308','#ec4899','#8b5a2b','#84cc16','#64748b','#14b8a6'];
let chainColor = {};

function originColor(code){
  return chainColor[code] || CHAIN_COLORS[0];
}

function assignChainColors(edges){
  const parents = {}, kids = {};
  edges.forEach(e => {
    (parents[e.tgt] = parents[e.tgt] || []).push(e.src);
    (kids[e.src] = kids[e.src] || []).push(e.tgt);
  });
  const size = root => {
    const seen = new Set(), stack = [root];
    while (stack.length) (kids[stack.pop()] || []).forEach(c => { if (!seen.has(c)){ seen.add(c); stack.push(c); } });
    return seen.size;
  };
  const roots = Object.keys(kids).filter(c => !parents[c]).sort((a,b) => size(b)-size(a) || a.localeCompare(b));
  // com mais de um pré-requisito, segue o caminho mais longo (empate: a cadeia maior)
  const memo = {};
  const trace = code => memo[code] || (memo[code] = !parents[code]
    ? {root:code, depth:0}
    : parents[code].map(p => ({root:trace(p).root, depth:trace(p).depth+1}))
        .sort((a,b) => b.depth-a.depth || roots.indexOf(a.root)-roots.indexOf(b.root))[0]);
  chainColor = {};
  [...Object.keys(kids), ...Object.keys(parents)].forEach(code => {
    const i = roots.indexOf(trace(code).root);
    chainColor[code] = CHAIN_COLORS[i] || `hsl(${(i*137.5)%360},70%,50%)`;
  });
}

function renderSVG(layout){
  const {pos, colOrder, origEdges, hopsByOrig} = layout;

  const maxColBottom = {};
  colOrder.forEach((k,ci) => {
    const inCol = Object.values(pos).filter(p => p.col === ci);
    maxColBottom[ci] = inCol.length ? Math.max(...inCol.map(p => p.y+p.h)) : 60;
  });
  const maxBottom = Math.max(60, ...Object.values(maxColBottom));

  const parts = [];

  colOrder.forEach((k,ci) => {
    const label = (phaseMeta[k]&&phaseMeta[k].label) || k;
    parts.push(`<text x="${ci*CONFIG.map.colSpacing + CONFIG.map.nodeWidth/2}" y="20" text-anchor="middle" class="colhead">${esc(label)}</text>`);
  });

  const offs = {};
  ['src','tgt'].forEach(side => {
    const other = side === 'src' ? 'tgt' : 'src', groups = {};
    origEdges.forEach(e => (groups[e[side]] = groups[e[side]] || []).push(e));
    Object.entries(groups).forEach(([code, list]) => {
      list.sort((a,b) => pos[a[other]].y - pos[b[other]].y);
      list.forEach((e,i) => offs[side+e.id] = ((i+1)/(list.length+1)-.5) * pos[code].h * arrowCfg.ports/100);
    });
  });

  assignChainColors(origEdges);
  origEdges.forEach(e => {
    const chain = hopsByOrig[e.id];
    if (!chain) return;
    const d = buildEdgePath(chain, pos, e.id, offs["src"+e.id], offs["tgt"+e.id]);
    parts.push(`<path d="${d}" class="edge" style="--ec:${originColor(e.src)}" data-src="${esc(e.src)}" data-tgt="${esc(e.tgt)}" marker-end="url(#arrow)"/>`);
  });

  Object.entries(pos).forEach(([code, n]) => {
    if (n.isDummy) return;
    const course = n.meta.course;
    const color = colorFor(code);
    const haTxt = course.ha ? (course.ha+' h/a') : '';
    const elective = course.tipo === 'Op' ? ' elective' : '';
    const stCls = statusClassFor(code);
    const selected = selectedCourseCode === code ? ' selected' : '';

    parts.push(`<g class="node ${stCls}${elective}${selected}" id="node-${esc(code)}" data-code="${esc(code)}" style="--course-color:${color}">
      <title>${esc(code)}: ${esc(course.name)}${course.prereqs&&course.prereqs.length?('\nPré-requisitos: '+course.prereqs.join(', ')):''}</title>
      <rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="8"/>
      <text x="${n.x+n.w/2}" y="${n.y+16}" text-anchor="middle" class="code">${esc(code)}</text>
      ${n.meta.lines.map((l,i)=>`<text x="${n.x+n.w/2}" y="${n.y+30+i*13}" text-anchor="middle" class="name">${esc(l)}</text>`).join('')}
      <text x="${n.x+n.w/2}" y="${n.y+n.h-8}" text-anchor="middle" class="meta">${esc(course.tipo)}${haTxt?(' • '+haTxt):''}</text>
    </g>`);
  });

  const holder = document.getElementById('svgHolder');
  holder.classList.toggle('colored', arrowCfg.colors);
  holder.style.setProperty('--eo', arrowCfg.alpha/100);
  holder.style.setProperty('--ew', arrowCfg.width);
  const totalW = (colOrder.length-1)*CONFIG.map.colSpacing + CONFIG.map.nodeWidth + 80;
  const totalH = maxBottom + 40;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-40 0 ${totalW} ${totalH}">
    <defs>
      <marker id="arrow" viewBox="0 0 6 6" markerWidth="${arrowCfg.head}" markerHeight="${arrowCfg.head}" refX="5" refY="3" orient="auto" markerUnits="userSpaceOnUse">
        <path d="M0,0 L6,3 L0,6 Z" fill="var(--text-secondary)"/>
      </marker>
    </defs>
    ${parts.join('')}
  </svg>`;
}

function buildLegend(){
  const el = document.getElementById('legend');
  const prefixItems = Object.entries(PREFIX_COLORS).map(([prefix,color]) =>
    `<span><span class="swatch" style="border-color:${color};background:var(--bg-secondary)"></span>${esc(prefix)}</span>`);
  const statusItems = [
    '<span><span class="swatch" style="background:var(--success);border-color:var(--success-border)"></span>Concluída</span>',
    '<span><span class="swatch" style="background:var(--info);border-color:var(--accent)"></span>Cursando</span>',
    '<span><span class="swatch" style="background:var(--bg-secondary);border-color:var(--accent)"></span>Disponível</span>',
    '<span><span class="swatch" style="background:var(--bg-tertiary);border-color:var(--border);opacity:.6"></span>Bloqueada</span>',
    '<span><span class="swatch" style="background:var(--bg-secondary);border-style:dashed;border-color:var(--border)"></span>Optativa</span>',
  ];
  el.innerHTML = statusItems.join('') + '<span style="width:1px;background:var(--border);align-self:stretch;"></span>' + prefixItems.join('');
}

function updateProgressBox(){
  const all = Object.keys(allCourseMeta), done = c => courseStatus[c]==='completo';
  const ob = (lastMain||[]).filter(c => c.tipo !== 'Op').map(c => c.code);
  const left = ob.filter(c => !done(c));
  const ha = list => list.reduce((n,c) => n + (parseInt(allCourseMeta[c].ha)||0), 0);
  const doing = all.filter(c => courseStatus[c]==='cursando');
  const free = left.filter(c => !courseStatus[c] && unlocked(c));
  const next = left.filter(c => !courseStatus[c] && !unlocked(c) && (allCourseMeta[c].prereqs||[]).every(p => !allCourseMeta[p] || done(p) || courseStatus[p]==='cursando'));
  const opt = all.filter(c => allCourseMeta[c].tipo === 'Op' && done(c));
  const pct = ha(ob) ? Math.round(100*(ha(ob)-ha(left))/ha(ob)) : 0;
  const key = free.map(c => [c, left.filter(d => (allCourseMeta[d].prereqs||[]).includes(c)).length]).filter(x => x[1]).sort((a,b) => b[1]-a[1]).slice(0,4);
  const stat = (n,l) => `<div class="stat"><b>${n}</b>${l}</div>`;
  document.getElementById('progressBox').innerHTML =
    `<div class="pbar"><i style="width:${pct}%"></i></div><div class="stats">` +
    stat(pct+'%','da carga obrigatória') + stat(left.length, `obrigatórias faltando (de ${ob.length})`) +
    stat(ha(left),'h/a obrigatórias restantes') + stat(doing.length, `cursando (${ha(doing)} h/a)`) +
    stat(free.length,'obrigatórias disponíveis agora') + stat(next.length,'liberam se passar nas atuais') +
    stat(opt.length, `optativas concluídas (${ha(opt)} h/a)`) + `</div>`;

  const prioritySection = document.getElementById('prioritySection');
  const priorityContent = document.getElementById('priorityContent');
  if (key.length) {
    prioritySection.classList.remove('hidden');
    priorityContent.innerHTML = key.map(([c,n]) => `
      <button class="priority-item" data-code="${esc(c)}">
        <span class="priority-code">${esc(c)}</span>
        <span class="priority-name">${esc(allCourseMeta[c].name)}</span>
        <span class="priority-count">destrava ${n} disciplina${n > 1 ? 's' : ''}</span>
      </button>
    `).join('');
  } else {
    prioritySection.classList.add('hidden');
    priorityContent.innerHTML = '';
  }
}