-- Agendaê: estrutura do banco de dados (SQLite)
-- Relacionamentos: uma matéria possui várias tarefas (1:N)
-- e uma tarefa possui várias subtarefas (1:N).

CREATE TABLE IF NOT EXISTS materias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL UNIQUE COLLATE NOCASE,
    cor TEXT NOT NULL DEFAULT '#7656c8'
);

CREATE TABLE IF NOT EXISTS tarefas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo TEXT NOT NULL,
    materia_id INTEGER NOT NULL,
    descricao TEXT,
    data_entrega TEXT NOT NULL,
    prioridade TEXT NOT NULL DEFAULT 'Média'
        CHECK (prioridade IN ('Baixa', 'Média', 'Alta')),
    status TEXT NOT NULL DEFAULT 'Pendente'
        CHECK (status IN ('Pendente', 'Concluída')),
    criada_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
    FOREIGN KEY (materia_id) REFERENCES materias (id)
);

-- Itens do checklist de uma tarefa. Uma tarefa possui várias subtarefas (1:N).
-- ON DELETE CASCADE: ao excluir a tarefa, as subtarefas dela somem junto.
CREATE TABLE IF NOT EXISTS subtarefas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tarefa_id INTEGER NOT NULL,
    texto TEXT NOT NULL,
    feita INTEGER NOT NULL DEFAULT 0 CHECK (feita IN (0, 1)),
    posicao INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (tarefa_id) REFERENCES tarefas (id) ON DELETE CASCADE
);
