# Modelo UML — Agendaê

## Diagrama de classes

```mermaid
classDiagram
    class Materia {
        +int id
        +str nome
        +str cor
        +int total_tarefas
        +int tarefas_pendentes
        +tarefas_concluidas() int
        +para_dicionario() dict
    }

    class Tarefa {
        +int id
        +str titulo
        +int materia_id
        +str descricao
        +date data_entrega
        +str prioridade
        +str status
        +datetime criada_em
        +list subtarefas
        +concluir()
        +reabrir()
        +progresso_checklist() tuple
        +para_dicionario() dict
    }

    class Subtarefa {
        +int id
        +int tarefa_id
        +str texto
        +bool feita
        +int posicao
        +alternar()
        +para_dicionario() dict
    }

    class MateriaDAO {
        +listar_todas() list
        +buscar_por_id(id) Materia
        +buscar_por_nome(nome) Materia
        +buscar_ou_cadastrar(nome) Materia
        +cadastrar(materia) Materia
        +atualizar(materia) Materia
        +excluir(id)
    }

    class TarefaDAO {
        +listar_todas() list
        +buscar_por_id(id) Tarefa
        +cadastrar(tarefa) Tarefa
        +restaurar(tarefa) Tarefa
        +atualizar(tarefa) Tarefa
        +excluir(id)
    }

    class SubtarefaDAO {
        +listar_por_tarefa(tarefa_id) list
        +listar_agrupadas() dict
        +buscar_por_id(id) Subtarefa
        +cadastrar(subtarefa) Subtarefa
        +atualizar(subtarefa) Subtarefa
        +excluir(id)
        +substituir_da_tarefa(tarefa_id, itens)
    }

    Materia "1" --> "0..*" Tarefa : possui
    Tarefa "1" *-- "0..*" Subtarefa : checklist
    MateriaDAO ..> Materia : salva e consulta
    TarefaDAO ..> Tarefa : salva e consulta
    SubtarefaDAO ..> Subtarefa : salva e consulta
    TarefaDAO --> SubtarefaDAO : usa
```

## Diagrama do banco (entidade-relacionamento)

```mermaid
erDiagram
    MATERIAS ||--o{ TAREFAS : possui
    TAREFAS ||--o{ SUBTAREFAS : "tem checklist"
    MATERIAS {
        int id PK
        text nome UK
        text cor
    }
    TAREFAS {
        int id PK
        text titulo
        int materia_id FK
        text descricao
        text data_entrega
        text prioridade
        text status
        text criada_em
    }
    SUBTAREFAS {
        int id PK
        int tarefa_id FK
        text texto
        int feita
        int posicao
    }
```

## Entidades e atributos

**Materia**
- `id`: identificador único (chave primária).
- `nome`: nome da disciplina (obrigatório e único, sem diferenciar maiúsculas).
- `cor`: cor usada no site, no formato `#RRGGBB`.

**Tarefa**
- `id`: identificador único (chave primária).
- `titulo`: nome da tarefa (obrigatório).
- `materia_id`: matéria da tarefa (chave estrangeira para `materias.id`).
- `descricao`: informações adicionais (opcional).
- `data_entrega`: data limite (obrigatório).
- `prioridade`: Baixa, Média ou Alta.
- `status`: Pendente ou Concluída.
- `criada_em`: data e hora do cadastro (preenchida pelo banco).

**Subtarefa** (item do checklist)
- `id`: identificador único (chave primária).
- `tarefa_id`: tarefa dona do item (chave estrangeira para `tarefas.id`).
- `texto`: o passo a fazer, ex.: "comprar isopor" (obrigatório).
- `feita`: 1 se o item já foi feito, 0 se não.
- `posicao`: ordem do item na lista.

## Relacionamentos e cardinalidade

**Materia 1 — N Tarefa**: uma matéria pode ter nenhuma ou várias tarefas, e cada tarefa pertence a exatamente uma matéria. A ligação é feita pela chave estrangeira `tarefas.materia_id`.

**Tarefa 1 — N Subtarefa**: uma tarefa pode ter nenhum ou vários itens de checklist, e cada item pertence a exatamente uma tarefa (chave estrangeira `subtarefas.tarefa_id`). É uma composição: o item não existe sem a tarefa, por isso o banco usa `ON DELETE CASCADE` e apaga o checklist junto com a tarefa.

## Regras
1. Toda tarefa precisa ter título, matéria e data de entrega.
2. O status começa como `Pendente` e aceita somente `Pendente` ou `Concluída`.
3. A prioridade começa como `Média` e aceita somente `Baixa`, `Média` ou `Alta`.
4. Não podem existir duas matérias com o mesmo nome.
5. Se a tarefa for cadastrada com uma matéria que ainda não existe, a matéria é criada.
6. Uma matéria só pode ser excluída quando não tiver tarefas.
7. Um checklist pode ter até 30 itens; itens em branco são ignorados.
8. Ao excluir uma tarefa, os itens do checklist dela também são apagados.
9. Uma tarefa ou matéria excluída pode ser restaurada (botão Desfazer) com o mesmo id.
