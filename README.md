# Agendaê

O Agendaê é um site para organizar as tarefas escolares. Você cadastra cada atividade com a matéria, a data de entrega e a prioridade, e acompanha tudo em um só lugar: o que está chegando, o que está atrasado e o que já foi feito.

Projeto feito como atividade escolar integrada de **Desenvolvimento de Websites**, **Programação Orientada a Objetos** e **Banco de Dados**.

## Páginas do site

| Página | O que tem |
|---|---|
| **Início** (`index.html`) | Lembrete das entregas de hoje e de amanhã, resumo (total, pendentes, atrasadas, concluídas), barra de progresso, próximas entregas e atrasadas |
| **Tarefas** (`tarefas.html`) | Lista com busca, filtros (situação, matéria, prioridade) e ordenação. Dá para concluir, editar, excluir (com Desfazer) e marcar os itens do checklist |
| **Nova tarefa** (`nova-tarefa.html`) | Formulário de cadastro e edição, com checklist de passos (subtarefas) |
| **Calendário** (`calendario.html`) | Visão do mês com as entregas de cada dia |
| **Matérias** (`materias.html`) | Matérias com cor, quantidade de tarefas e progresso. Dá para criar, editar e excluir |
| **Sobre** (`sobre.html`) | Explicação do projeto, das tecnologias e das rotas da API |

Em todas as páginas: **modo escuro** (botão 🌙 no topo), avisos animados e janela de confirmação antes de editar ou excluir.

## Como executar

1. Instale o [Python](https://www.python.org/downloads/) (marque a opção **Add Python to PATH** na instalação).
2. Abra um terminal na pasta do projeto e instale as dependências:

   ```bash
   pip install -r requirements.txt
   ```

3. Inicie o servidor:

   ```bash
   python app.py
   ```

4. Abra no navegador: **http://127.0.0.1:5000**

O próprio Flask entrega o site e a API, então só precisa de **um** terminal. O banco (`database/agendae.db`) é criado sozinho na primeira vez.

## Testes automáticos

```bash
python -m pytest
```

Os testes ficam em `tests/test_api.py` e usam um banco temporário, então não apagam suas tarefas.

## Organização das pastas

```
organiza-mais/
├── app.py                  # Inicia o Flask (site + API)
├── requirements.txt        # Bibliotecas do Python
├── database/
│   ├── schema.sql          # Criação das tabelas
│   └── conexao.py          # Conexão com o SQLite
├── models/                 # Classes (POO)
│   ├── tarefa.py
│   ├── subtarefa.py
│   └── materia.py
├── daos/                   # Acesso ao banco (DAO)
│   ├── tarefa_dao.py
│   ├── subtarefa_dao.py
│   └── materia_dao.py
├── routes/                 # Rotas da API (Flask Blueprint)
│   ├── tarefa_routes.py
│   ├── subtarefa_routes.py
│   └── materia_routes.py
├── frontend/               # Site (HTML, CSS e JavaScript)
│   ├── index.html, tarefas.html, nova-tarefa.html,
│   │   calendario.html, materias.html, sobre.html, 404.html
│   ├── css/style.css
│   └── js/                 # comum.js + um arquivo por página
├── tests/test_api.py       # Testes automáticos
├── docs/modelo_uml.md      # Diagrama de classes e do banco
└── entregas/               # Explicação de cada etapa do trabalho
```

## Banco de dados

Três tabelas ligadas por chave estrangeira: uma **matéria** tem várias **tarefas** (1:N) e uma **tarefa** tem várias **subtarefas**, os itens do checklist (1:N). Ao excluir uma tarefa, o checklist dela é apagado junto (`ON DELETE CASCADE`). Veja o diagrama em [`docs/modelo_uml.md`](docs/modelo_uml.md).

## Rotas da API

| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/tarefas` | Lista todas as tarefas |
| GET | `/api/tarefas/<id>` | Mostra uma tarefa |
| POST | `/api/tarefas` | Cadastra uma tarefa |
| PUT | `/api/tarefas/<id>` | Edita uma tarefa |
| PATCH | `/api/tarefas/<id>/status` | Conclui ou reabre uma tarefa |
| DELETE | `/api/tarefas/<id>` | Exclui uma tarefa |
| POST | `/api/tarefas/restaurar` | Coloca de volta uma tarefa excluída (botão Desfazer) |
| POST | `/api/tarefas/<id>/subtarefas` | Adiciona um item ao checklist |
| PATCH | `/api/subtarefas/<id>` | Marca ou desmarca um item do checklist |
| DELETE | `/api/subtarefas/<id>` | Remove um item do checklist |
| GET | `/api/materias` | Lista as matérias com a contagem de tarefas |
| POST | `/api/materias` | Cadastra uma matéria |
| PUT | `/api/materias/<id>` | Edita nome e cor |
| DELETE | `/api/materias/<id>` | Exclui uma matéria (só se não tiver tarefas) |
| POST | `/api/materias/restaurar` | Coloca de volta uma matéria excluída (botão Desfazer) |

Exemplo de JSON para cadastrar uma tarefa:

```json
{
  "titulo": "Trabalho de História",
  "materia": "História",
  "data_entrega": "2026-12-01",
  "prioridade": "Alta",
  "descricao": "Capítulo 3",
  "subtarefas": [{ "texto": "Ler o capítulo" }, { "texto": "Fazer o resumo" }]
}
```

Se a matéria ainda não existir, ela é criada automaticamente.

## Tecnologias

- HTML, CSS e JavaScript (Fetch API)
- Python e Flask
- SQLite

## Sobre a publicação na Vercel

O projeto tem um `vercel.json` para publicar na Vercel. Lá o banco SQLite fica numa pasta temporária, então **as tarefas podem sumir** de tempos em tempos. Para apresentar o trabalho, o mais seguro é rodar no computador com `python app.py`.
