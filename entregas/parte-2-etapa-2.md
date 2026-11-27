# Parte 2 — Etapa 2: Back-end com Python

Arquivos desta parte:
- `models/tarefa.py`, `models/materia.py` e `models/subtarefa.py`: classes do sistema.
- `daos/tarefa_dao.py`, `daos/materia_dao.py` e `daos/subtarefa_dao.py`: cadastro, consulta, edição e exclusão no banco.
- `routes/tarefa_routes.py`, `routes/materia_routes.py` e `routes/subtarefa_routes.py`: rotas da API.
- `app.py`: inicialização do Flask (também entrega as páginas do site).
- `tests/test_api.py`: testes automáticos das rotas.
- `requirements.txt`: bibliotecas necessárias.

## Rotas
- `GET /api/tarefas`: lista as tarefas.
- `GET /api/tarefas/<id>`: mostra uma tarefa.
- `POST /api/tarefas`: cadastra uma tarefa enviada em JSON.
- `PUT /api/tarefas/<id>`: edita uma tarefa.
- `PATCH /api/tarefas/<id>/status`: conclui ou reabre uma tarefa.
- `DELETE /api/tarefas/<id>`: exclui uma tarefa.
- `POST /api/tarefas/restaurar`: coloca de volta uma tarefa excluída (botão Desfazer).
- `POST /api/tarefas/<id>/subtarefas`, `PATCH /api/subtarefas/<id>` e `DELETE /api/subtarefas/<id>`: checklist da tarefa.
- `GET`, `POST /api/materias` e `PUT`, `DELETE /api/materias/<id>`: o mesmo para as matérias.

Todas as rotas validam os dados e respondem com um JSON `{"erro": "..."}` e o código HTTP certo (400, 404 ou 409) quando algo está errado.
