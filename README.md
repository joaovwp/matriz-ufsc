# Matriz UFSC

Ferramenta para transformar currículos de cursos da UFSC em matrizes curriculares visuais e interativas.

O sistema lê o PDF do currículo exportado pelo sistema da UFSC, identifica automaticamente as disciplinas, suas respectivas fases e os pré-requisitos, gerando um mapa visual que facilita a compreensão da estrutura do curso.

## Como Funciona

Basta selecionar seu curso na lista ou carregar o PDF do currículo e o sistema extrai as disciplinas, fases e pré-requisitos automaticamente, gera um grafo visual com as dependências entre disciplinas, permite navegar, fazer zoom e exportar o mapa, salva seu progresso localmente e lembra sua última seleção de curso.

## Funcionalidades

Seleção de curso com lista de currículos disponíveis, extração automática de currículos em PDF da UFSC, mapa visual interativo com setas indicando pré-requisitos, marcação de progresso (não iniciada, cursando, concluída), identificação de disciplinas disponíveis baseada nos pré-requisitos já cursados, exportação para PDF e PNG, tema claro/escuro, responsivo funciona em desktop e mobile, persistência local seu progresso e seleção de curso são salvos no navegador.

## Como Usar

### Selecionar curso da lista
Na tela inicial, escolha seu curso na lista organizada por cidade. O currículo será carregado automaticamente e sua seleção será lembrada na próxima vez que abrir o aplicativo.

### Abrir arquivo manualmente
Clique em Abrir arquivo manualmente e escolha o PDF do currículo exportado pelo sistema da UFSC (relatório CURRÍCULO DO CURSO). Aguarde o processamento automático e o mapa será gerado com as disciplinas organizadas por fase.

### Navegar pelo mapa
Clique em uma disciplina para ver detalhes e marcar seu progresso. Use os controles de zoom e pan para navegar pelo mapa. Exporte o mapa como PDF ou PNG se desejar. Use o botão Trocar curso para selecionar outro currículo.

## Correção Manual

Se algum pré-requisito for extraído incorretamente, abra a seção Corrigir disciplinas, edite os códigos de pré-requisitos diretamente na tabela e clique em Atualizar mapa para regenerar.

## Exemplo

<img width="600" height="300" alt="Mapa Curricular" src="https://github.com/user-attachments/assets/53b79b4d-be73-489f-9fc3-2e030d9516b5" />
