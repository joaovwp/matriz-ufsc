# Matriz UFSC

Ferramenta para transformar currículos de cursos da UFSC em matrizes curriculares visuais e interativas.

O sistema lê o PDF do currículo, identifica as disciplinas, suas respectivas fases e os pré-requisitos, gerando um mapa visual que facilita a compreensão da estrutura do curso.

## Funcionalidades

- Leitura e interpretação de currículos em PDF
- Identificação das disciplinas e suas fases
- Extração dos pré-requisitos
- Geração automática da matriz curricular
- Representação das dependências entre disciplinas por meio de setas
- Organização das disciplinas conforme a estrutura original do currículo
- Marcação de progresso (não iniciada, cursando, concluída)
- Exportação para PDF e PNG
- Tema claro/escuro
- Responsivo (funciona em desktop e mobile)

## Estrutura do Projeto

```
matriz-ufsc/
├── css/
│   └── styles.css      # Estilos globais
├── js/
│   ├── config.js       # Configurações centralizadas
│   ├── storage.js      # Gerenciamento de localStorage
│   ├── parser.js       # Extração e parsing do PDF
│   ├── graph.js        # Layout e renderização do grafo SVG
│   ├── ui.js           # Manipulação do DOM
│   ├── interactions.js # Hover, pan/zoom, exportação
│   └── main.js         # Ponto de entrada e inicialização
├── index.html          # Estrutura HTML
├── README.md           # Este arquivo
└── .gitignore
```

## Desenvolvimento Local

Para desenvolver localmente, você precisa de um servidor HTTP (navegadores bloqueiam requisições locais por segurança).

### Opção 1: Python (instalado por padrão na maioria dos sistemas)

```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

### Opção 2: Node.js (via serve)

```bash
npx serve .
```

### Opção 3: VS Code Live Server

Instale a extensão "Live Server" e clique com botão direito no index.html → "Open with Live Server".

Após iniciar o servidor, acesse: `http://localhost:8000`

## Deploy no GitHub Pages

### Passo 1: Criar repositório no GitHub

1. Vá para [github.com](https://github.com) e crie um novo repositório
2. Não inicialize com README (já existe um)

### Passo 2: Fazer push do código

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/matriz-ufsc.git
git push -u origin main
```

### Passo 3: Ativar GitHub Pages

1. Vá para Settings → Pages
2. Em "Source", selecione:
   - Branch: `main`
   - Folder: `/ (root)`
3. Clique em "Save"
4. Aguarde ~1-2 minutos
5. Seu site estará em: `https://SEU-USUARIO.github.io/matriz-ufsc/`

### Passo 4: Atualizações futuras

Sempre que fizer mudanças:

```bash
git add .
git commit -m "Descrição da mudança"
git push
```

O GitHub Pages atualiza automaticamente em ~1 minuto.

## Como Usar

1. Clique em "Selecionar PDF" e escolha o PDF do currículo exportado pelo sistema da UFSC
2. Aguarde o processamento
3. O mapa será gerado automaticamente
4. Clique em disciplinas para ver detalhes e marcar progresso
5. Use os controles para zoom, pan e exportação

## Compartilhando com Professores

O projeto está estruturado de forma profissional e pode ser compartilhado:

- **Via GitHub Pages**: Envie o link do site (ex: `https://seu-usuario.github.io/matriz-ufsc/`)
- **Via Fork**: Professores podem fazer fork do repositório e hospedar suas próprias versões
- **Download**: O código é modular e fácil de entender para modificações

## Licença

Consulte o arquivo LICENSE para detalhes.
