# Parte 1 — Etapa 1: Modelagem e banco de dados

Arquivos desta parte:
- `docs/modelo_uml.md`: diagrama de classes e diagrama do banco.
- `database/schema.sql`: criação das tabelas `materias`, `tarefas` e `subtarefas`.
- `database/conexao.py`: conexão com o SQLite.

## Tabelas
- `materias`: nome e cor de cada disciplina.
- `tarefas`: título, matéria, descrição, data de entrega, prioridade, status e data de cadastro.
- `subtarefas`: itens do checklist de cada tarefa (texto, feito ou não e ordem).

As tabelas são ligadas por chaves estrangeiras: uma matéria tem várias tarefas (`tarefas.materia_id`) e uma tarefa tem vários itens de checklist (`subtarefas.tarefa_id`, com `ON DELETE CASCADE`).
