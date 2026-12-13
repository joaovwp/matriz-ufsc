# Matriz UFSC

Ferramenta para transformar currículos de cursos da UFSC em matrizes curriculares visuais e interativas.

O sistema lê o PDF do currículo exportado pelo sistema da UFSC, identifica automaticamente as disciplinas, suas respectivas fases e os pré-requisitos, gerando um mapa visual que facilita a compreensão da estrutura do curso.

## Como Funciona

Basta carregar o PDF do currículo e o sistema:
- Extrai as disciplinas, fases e pré-requisitos automaticamente
- Gera um grafo visual com as dependências entre disciplinas
- Permite navegar, fazer zoom e exportar o mapa
- Salva seu progresso localmente (disciplinas cursando/concluídas)

## Funcionalidades

- ✅ **Extração automática** de currículos em PDF da UFSC
- ✅ **Mapa visual interativo** com setas indicando pré-requisitos
- ✅ **Marcação de progresso** (não iniciada, cursando, concluída)
- ✅ **Identificação de disciplinas disponíveis** baseada nos pré-requisitos já cursados
- ✅ **Exportação** para PDF e PNG
- ✅ **Tema claro/escuro**
- ✅ **Responsivo** - funciona em desktop e mobile
- ✅ **Persistência local** - seu progresso é salvo no navegador

## Como Usar

1. Clique em **"Selecionar PDF"** e escolha o PDF do currículo exportado pelo sistema da UFSC (relatório "CURRÍCULO DO CURSO")
2. Aguarde o processamento automático
3. O mapa será gerado com as disciplinas organizadas por fase
4. **Clique em uma disciplina** para ver detalhes e marcar seu progresso
5. Use os controles de **zoom** e **pan** para navegar pelo mapa
6. **Exporte** o mapa como PDF ou PNG se desejar

## Correção Manual

Se algum pré-requisito for extraído incorretamente:
1. Abra a seção **"Corrigir disciplinas"**
2. Edite os códigos de pré-requisitos diretamente na tabela
3. Clique em **"Atualizar mapa"** para regenerar

## Exemplo

<!-- Para adicionar uma imagem no README, hospede em um serviço externo (imgur, etc) e cole a URL abaixo -->
<!-- ![Mapa Curricular](URL_DA_IMAGEM_AQUI) -->
<img width="600" height="300" alt="firefox_2hASh27ZHz" src="https://github.com/user-attachments/assets/53b79b4d-be73-489f-9fc3-2e030d9516b5" />
