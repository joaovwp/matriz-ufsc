/* Parser de PDF do currículo UFSC */
const SKIP_RE = /(CURRÍCULO DO CURSO|^Curso:|^Currículo:|^Habilitação:|SeTIC\s*-\s*Superintend|Página:\s*\d+|^\d{2}\/\d{2}\/\d{4}|^Conjunto$|Disciplina\s*Tipo\s*H\/A|^DOCUMENTO|^Objetivo:|^Titulação:|^Diplomado em:|^Período de Conclusão|^Carga Horária|^Número de aulas|^Coordenador do Curso|^Telefone:|^Documentação:|^Resolução|^Autorizado Portaria|^Reconhecimento do Curso)/i;
const PHASE_RE = /^(\d+)\s*ª?\s*FASE$/i;
const OPT_RE = /^DISCIPLINAS OPTATIVAS$/i;
const ATV_RE = /^ATIVIDADES COMPLEMENTARES$/i;
const ROWSTART_RE = /^(-|[A-Z]{2,6}\d{3,5})\s+(.*)$/;
const TIPO_RE = /\b(Ob|Op|Es|Ex)\b/;
const CODE_RE = /[A-Z]{2,6}\d{3,5}/g;
const EMENTA_START_RE = /^(Ementa:|EMENTA:|Objetivos:|OBJETIVOS:|Descrição:|DESCRIÇÃO:)$/i;

async function extractLines(file){
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({data: buf}).promise;
  const lines = [];

  for (let p = 1; p <= pdf.numPages; p++){
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const items = content.items
      .map(it => ({str: it.str, x: it.transform[4], y: it.transform[5], w: it.width || 0}))
      .filter(it => it.str.trim() !== '');

    items.sort((a,b)=> (b.y - a.y) || (a.x - b.x));

    let cur = [];
    let curY = null;
    const pageLines = [];

    for (const it of items){
      if (curY === null || Math.abs(it.y - curY) <= CONFIG.pdf.yTolerance){
        cur.push(it);
        if (curY === null) curY = it.y;
      } else {
        pageLines.push(finalizeLine(cur));
        cur = [it];
        curY = it.y;
      }
    }
    if (cur.length) pageLines.push(finalizeLine(cur));
    lines.push(...pageLines);
  }
  return lines;
}

function finalizeLine(items){
  items.sort((a,b)=>a.x-b.x);
  let text = '';
  let prev = null;
  for (const it of items){
    if (prev){
      const gap = it.x - (prev.x + prev.w);
      text += gap > 1.2 ? ' ' : '';
    }
    text += it.str;
    prev = it;
  }
  return text.replace(/\s+/g,' ').trim();
}

function parseCurriculo(lines){
  const phases = {};
  let currentPhase = null;
  let pendingHA = null;
  let currentEmenta = null;
  const warnings = [];
  let optCounter = 0;

  function ensurePhase(key, label, order){
    if (!phases[key]) phases[key] = {label, order, courses:[]};
    return phases[key];
  }

  const n = lines.length;
  let i = 0;
  while (i < n){
    const line = lines[i];
    if (!line){ i++; continue; }
    if (SKIP_RE.test(line)){ i++; continue; }

    let m;

    if (EMENTA_START_RE.test(line)){
      currentEmenta = line.replace(EMENTA_START_RE, '').trim();
      i++;
      while (i < n && lines[i] && !SKIP_RE.test(lines[i]) && !PHASE_RE.test(lines[i]) && !OPT_RE.test(lines[i]) && !ATV_RE.test(lines[i]) && !ROWSTART_RE.test(lines[i])){
        if (lines[i].trim().length < 10 && /^[A-Z]/.test(lines[i])) break;
        currentEmenta += ' ' + lines[i].trim();
        i++;
      }
      continue;
    }

    if ((m = PHASE_RE.exec(line))){
      const num = parseInt(m[1],10);
      currentPhase = ensurePhase('F'+num, num+'ª Fase', num);
      pendingHA = null;
      currentEmenta = null;
      i++;
      continue;
    }

    if (OPT_RE.test(line)){
      currentPhase = ensurePhase('OPT','Optativas', 9000);
      pendingHA = null;
      currentEmenta = null;
      i++;
      continue;
    }

    if (ATV_RE.test(line)){
      currentPhase = ensurePhase('ATV','Atividades Complementares', 9001);
      pendingHA = null;
      currentEmenta = null;
      i++;
      continue;
    }

    if (/^\d{1,4}$/.test(line) && currentPhase){
      pendingHA = line;
      i++;
      continue;
    }

    if (currentPhase && ROWSTART_RE.test(line) && TIPO_RE.test(line.slice(0,90))){
      let rowText = line;
      let j = i + 1;

      while (j < n){
        const l2 = lines[j];
        if (l2 == null){ j++; continue; }
        if (SKIP_RE.test(l2)){ j++; continue; }
        if (/^\d{1,4}$/.test(l2)) break;
        if (PHASE_RE.test(l2) || OPT_RE.test(l2) || ATV_RE.test(l2)) break;
        if (ROWSTART_RE.test(l2) && TIPO_RE.test(l2.slice(0,90))) break;
        rowText += ' ' + l2;
        j++;
      }

      const course = parseRow(rowText, pendingHA, currentEmenta, warnings, () => (++optCounter));
      if (course) currentPhase.courses.push(course);
      pendingHA = null;
      currentEmenta = null;
      i = j;
      continue;
    }
    i++;
  }
  return {phases, warnings};
}

function parseRow(rowText, ha, ementa, warnings, nextOptId){
  const m = ROWSTART_RE.exec(rowText);
  if (!m) return null;

  let code = m[1];
  let rest = m[2];
  const tm = TIPO_RE.exec(rest);

  if (!tm){
    warnings.push('Linha ignorada (sem Tipo): ' + rowText.slice(0,80));
    return null;
  }

  const tipo = tm[1];
  const name = rest.slice(0, tm.index).replace(/\s+/g,' ').trim();
  let tail = rest.slice(tm.index + tipo.length).trim();

  const am = /^(\d+)\s*(.*)$/.exec(tail);
  let aulas = null;
  if (am){
    aulas = am[1];
    tail = am[2];
  }

  if (code === '-'){
    code = 'OPT' + nextOptId() + '_' + (name.replace(/[^A-Za-z0-9]+/g,'').slice(0,12) || 'ITEM');
  }

  const allCodes = tail.match(CODE_RE) || [];
  const prereqs = [...new Set(allCodes.filter(c => !c.startsWith('ARA') && c !== code))];
  const equivalents = [...new Set(allCodes.filter(c => c.startsWith('ARA')))];

  return {
    code,
    name: name || code,
    tipo,
    ha: aulas || ha || '',
    ementa: ementa || '',
    prereqs,
    equivalents
  };
}
