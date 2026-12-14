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

let chainMode = false;
try {
  chainMode = localStorage.getItem('unipathChain') === '1';
} catch(e){}

let currentTheme = localStorage.getItem('unipathTheme') || 'auto';

let selectedCoursePath = null;
try {
  selectedCoursePath = localStorage.getItem('unipathSelectedCourse');
} catch(e){}

function persistStatus(){
  try {
    localStorage.setItem('unipathStatus', JSON.stringify(courseStatus));
  } catch(e){}
}

function persistSelectedCourse(path){
  try {
    selectedCoursePath = path;
    localStorage.setItem('unipathSelectedCourse', path);
  } catch(e){}
}

function clearSelectedCourse(){
  try {
    selectedCoursePath = null;
    localStorage.removeItem('unipathSelectedCourse');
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

function saveChainMode(){
  try {
    localStorage.setItem('unipathChain', chainMode ? '1' : '0');
  } catch(e){}
}

const THEMES = ['light','sepia','grafite','dark','auto'];

function applyTheme(theme){
  // Migrar tema antigo
  if (theme === 'lousa') theme = 'grafite';

  // Se for auto, detectar preferência do sistema
  let actualTheme = theme;
  if (theme === 'auto') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    actualTheme = prefersDark ? 'dark' : 'light';
  }

  // Validar tema
  if (!THEMES.includes(theme)) theme = 'auto';
  if (!THEMES.includes(actualTheme)) actualTheme = 'light';

  // Aplicar ao documento
  document.documentElement.setAttribute('data-theme', actualTheme);

  // Atualizar select
  const select = document.getElementById('themeSelect');
  if (select) select.value = theme;

  currentTheme = actualTheme;
  try { localStorage.setItem('unipathTheme', theme); } catch(e){}
}
