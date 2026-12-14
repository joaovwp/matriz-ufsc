/* Gerenciamento de localStorage */
let courseStatus = {};
try {
  courseStatus = JSON.parse(localStorage.getItem('unipathStatus') || '{}');
} catch(e){
  courseStatus = {};
}

let arrowCfg = {...ARROW_DEF};
try {
  const saved = JSON.parse(localStorage.getItem('unipathArrows') || '{}');
  if (!saved.width) delete saved.alpha;
  Object.assign(arrowCfg, saved);
} catch(e){}

let currentTheme = localStorage.getItem('unipathTheme') || 'light';

function persistStatus(){
  try {
    localStorage.setItem('unipathStatus', JSON.stringify(courseStatus));
  } catch(e){}
}

function clearStatus(){
  courseStatus = {};
  persistStatus();
}

function saveArrows(){
  try {
    localStorage.setItem('unipathArrows', JSON.stringify(arrowCfg));
  } catch(e){}
}

const THEMES = ['light','sepia','grafite','lousa'];

function applyTheme(theme){
  if (theme === 'dark') theme = 'grafite'; // preferência salva na versão antiga
  if (!THEMES.includes(theme)) theme = 'light';
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('themeSelect').value = theme;
  currentTheme = theme;
  try { localStorage.setItem('unipathTheme', theme); } catch(e){}
}
