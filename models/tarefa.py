class Tarefa:
    """Representa uma tarefa escolar."""

    STATUS_VALIDOS = ("Pendente", "Concluída")
    PRIORIDADES_VALIDAS = ("Baixa", "Média", "Alta")

    def __init__(self, titulo, materia_id, data_entrega, descricao="",
                 prioridade="Média", status="Pendente", id=None,
                 materia="", cor="", criada_em=None):
        self.id = id
        self.titulo = titulo
        self.materia_id = materia_id
        self.descricao = descricao
        self.data_entrega = data_entrega
        self.prioridade = prioridade
        self.status = status
        self.criada_em = criada_em
        # Nome e cor da matéria vêm da tabela "materias" (JOIN).
        self.materia = materia
        self.cor = cor
        # Itens do checklist (objetos Subtarefa).
        self.subtarefas = []

    def concluir(self):
        self.status = "Concluída"

    def reabrir(self):
        self.status = "Pendente"

    def progresso_checklist(self):
        """Quantos itens do checklist já foram feitos, ex.: (2, 3)."""
        feitas = sum(1 for s in self.subtarefas if s.feita)
        return feitas, len(self.subtarefas)

    def para_dicionario(self):
        """Prepara os dados da tarefa para serem enviados em JSON."""
        return {
            "id": self.id,
            "titulo": self.titulo,
            "materia_id": self.materia_id,
            "materia": self.materia,
            "cor": self.cor,
            "descricao": self.descricao,
            "data_entrega": self.data_entrega,
            "prioridade": self.prioridade,
            "status": self.status,
            "criada_em": self.criada_em,
            "subtarefas": [s.para_dicionario() for s in self.subtarefas],
            "subtarefas_feitas": self.progresso_checklist()[0]
        }
