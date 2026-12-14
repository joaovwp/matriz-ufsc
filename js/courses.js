/* Gerenciamento de cursos disponíveis e mapeamento de nomes */

/* Mapeamento centralizado de nomes técnicos para nomes amigáveis */
const COURSE_NAME_MAP = {
  'fisioterapia': 'Fisioterapia',
  'tecnologia_da_informação_e_comunicação': 'Tecnologia da Informação e Comunicação',
  'engenharia_de_computação': 'Engenharia de Computação',
  'engenharia_de_energia': 'Engenharia de Energia',
  'medicina': 'Medicina',
  'sistemas_informacao': 'Sistemas de Informação',
  'ciencia_computacao': 'Ciência da Computação',
  'engenharia_civil': 'Engenharia Civil',
  'engenharia_eletrica': 'Engenharia Elétrica',
  'engenharia_mecanica': 'Engenharia Mecânica',
  'engenharia_quimica': 'Engenharia Química',
  'engenharia_producao': 'Engenharia de Produção',
  'administracao': 'Administração',
  'ciencias_contabeis': 'Ciências Contábeis',
  'direito': 'Direito',
  'economia': 'Economia',
  'pedagogia': 'Pedagogia',
  'psicologia': 'Psicologia',
  'servico_social': 'Serviço Social',
  'design': 'Design',
  'arquitetura': 'Arquitetura e Urbanismo',
  'farmacia': 'Farmácia',
  'enfermagem': 'Enfermagem',
  'nutricao': 'Nutrição',
  'odontologia': 'Odontologia',
  'educacao_fisica': 'Educação Física',
  'geografia': 'Geografia',
  'historia': 'História',
  'letras': 'Letras',
  'matematica': 'Matemática',
  'fisica': 'Física',
  'quimica': 'Química',
  'biologia': 'Biologia',
  'ciencias_biologicas': 'Ciências Biológicas',
  'jornalismo': 'Jornalismo',
  'publicidade': 'Publicidade e Propaganda',
  'relacoes_publicas': 'Relações Públicas',
  'musica': 'Música',
  'artes_visuais': 'Artes Visuais',
  'cinema': 'Cinema',
  'teatro': 'Teatro',
  'design_grafico': 'Design Gráfico',
  'design_de_interiores': 'Design de Interiores',
  'design_de_moda': 'Design de Moda',
  'design_de_produto': 'Design de Produto'
};

/* Lista de cursos disponíveis organizados por cidade e ano */
const AVAILABLE_COURSES = {
  'araranguá': [
    { year: 2016, file: '2016-fisioterapia.PDF' },
    { year: 2017, file: '2017-tecnologia_da_informação_e_comunicação.PDF' },
    { year: 2020, file: '2020-engenharia_de_computação.PDF' },
    { year: 2025, file: '2025-engenharia_de_energia.PDF' },
    { year: 2025, file: '2025-medicina.PDF' }
  ]
  // Adicionar outras cidades aqui conforme necessário
  // Exemplo:
  // 'florianópolis': [
  //   { year: 2020, file: '2020-engenharia_civil.PDF' },
  //   { year: 2021, file: '2021-ciencia_computacao.PDF' }
  // ]
};

/**
 * Obtém nome amigável do curso a partir do nome do arquivo
 * @param {string} filename - Nome do arquivo (ex: 2020-engenharia_de_computação.PDF)
 * @returns {string} Nome amigável do curso
 */
function getCourseDisplayName(filename) {
  const match = filename.match(/^\d+-(.+)\.pdf?$/i);
  if (!match) return filename;
  
  const courseKey = match[1].toLowerCase();
  return COURSE_NAME_MAP[courseKey] || formatTitleCase(match[1]);
}

/**
 * Formata texto para Title Case
 * @param {string} text - Texto para formatar
 * @returns {string} Texto formatado
 */
function formatTitleCase(text) {
  return text
    .toLowerCase()
    .split(/[_\s]+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Obtém lista de cursos disponíveis organizados por cidade
 * @returns {Object} Objeto com cidades como chaves e array de cursos como valores
 */
function getAvailableCourses() {
  return AVAILABLE_COURSES;
}

/**
 * Obtém caminho completo do arquivo de curso
 * @param {string} city - Nome da cidade
 * @param {string} filename - Nome do arquivo
 * @returns {string} Caminho relativo do arquivo
 */
function getCoursePath(city, filename) {
  return `cursos/${city}/${filename}`;
}

/**
 * Obtém informações do curso a partir do caminho salvo
 * @param {string} savedPath - Caminho salvo no localStorage
 * @returns {Object|null} Objeto com {city, filename, displayName} ou null se inválido
 */
function parseSavedCoursePath(savedPath) {
  const match = savedPath.match(/^cursos\/([^\/]+)\/(.+)$/);
  if (!match) return null;
  
  const city = match[1];
  const filename = match[2];
  const displayName = getCourseDisplayName(filename);
  
  return { city, filename, displayName };
}

/**
 * Verifica se um curso existe na lista de disponíveis
 * @param {string} city - Nome da cidade
 * @param {string} filename - Nome do arquivo
 * @returns {boolean} True se o curso existe
 */
function courseExists(city, filename) {
  if (!AVAILABLE_COURSES[city]) return false;
  return AVAILABLE_COURSES[city].some(c => c.file === filename);
}
