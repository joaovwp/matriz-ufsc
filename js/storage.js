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

function applyTheme(theme){
  document.documentElement.setAttribute('data-theme', theme);
  const lightIcon = document.getElementById('themeIconLight');
  const darkIcon = document.getElementById('themeIconDark');
  const text = document.getElementById('themeText');

  if (theme === 'dark') {
    lightIcon.style.display = 'block';
    darkIcon.style.display = 'none';
    text.textContent = 'Claro';
  } else {
    lightIcon.style.display = 'none';
    darkIcon.style.display = 'block';
    text.textContent = 'Escuro';
  }
  currentTheme = theme;
  localStorage.setItem('unipathTheme', theme);
}

function toggleTheme(){
  applyTheme(currentTheme === 'light' ? 'dark' : 'light');
}
