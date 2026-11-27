class Materia:
    """Representa uma matéria (disciplina) da escola."""

    COR_PADRAO = "#7656c8"

    def __init__(self, nome, cor=COR_PADRAO, id=None, total_tarefas=0, tarefas_pendentes=0):
        self.id = id
        self.nome = nome
        self.cor = cor
        self.total_tarefas = total_tarefas
        self.tarefas_pendentes = tarefas_pendentes

    def tarefas_concluidas(self):
        return self.total_tarefas - self.tarefas_pendentes

    def para_dicionario(self):
        """Prepara os dados da matéria para serem enviados em JSON."""
        return {
            "id": self.id,
            "nome": self.nome,
            "cor": self.cor,
            "total_tarefas": self.total_tarefas,
            "tarefas_pendentes": self.tarefas_pendentes,
            "tarefas_concluidas": self.tarefas_concluidas()
        }
