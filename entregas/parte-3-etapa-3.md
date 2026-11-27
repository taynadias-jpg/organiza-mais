# Parte 3 — Etapa 3: Front-end integrado

Arquivos desta parte (pasta `frontend/`):
- `index.html`: página inicial com resumo e próximas entregas.
- `tarefas.html`: lista de tarefas com busca, filtros e ações.
- `nova-tarefa.html`: formulário de cadastro e edição.
- `calendario.html`: calendário do mês com as entregas.
- `materias.html`: cadastro e progresso das matérias.
- `sobre.html`: explicação do projeto.
- `404.html`: página de erro para endereços que não existem.
- `css/style.css`: aparência responsiva (funciona no celular).
- `js/comum.js`: funções usadas por todas as páginas (Fetch, datas, avisos, menu).
- `js/inicio.js`, `js/tarefas.js`, `js/formulario.js`, `js/calendario.js`, `js/materias.js`: um arquivo para cada página.

## O que funciona
1. As páginas consultam a API com `fetch()` (GET) e mostram os dados sem recarregar.
2. Os formulários enviam os dados com POST (cadastro) e PUT (edição), usando `Content-Type: application/json` e `JSON.stringify()`.
3. As tarefas podem ser concluídas (PATCH) e excluídas (DELETE) direto da lista.
4. Há validação dos campos e avisos de sucesso ou de erro.
5. O texto digitado é mostrado com `textContent`, o que impede que alguém injete código na página.
6. Extras: checklist dentro de cada tarefa, botão Desfazer depois de excluir, lembrete de entregas no Início, modo escuro salvo no navegador (`localStorage`) e janelas de confirmação antes de editar ou excluir.

## Como executar o projeto completo
1. Abra o terminal na pasta principal do projeto.
2. Instale as dependências: `pip install -r requirements.txt`.
3. Inicie o servidor: `python app.py`.
4. Abra no navegador: `http://127.0.0.1:5000`.

## Teste esperado
- Ao cadastrar uma tarefa, ela aparece na lista, no calendário e no resumo da página inicial.
- Ao marcar como concluída, a barra de progresso aumenta.
- Uma tarefa com data passada e ainda pendente aparece como atrasada.
- Se o Flask estiver desligado, as páginas mostram uma mensagem de conexão.
