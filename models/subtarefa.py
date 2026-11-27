class Subtarefa:
    """Um item do checklist de uma tarefa (ex.: "comprar isopor")."""

    def __init__(self, texto, tarefa_id=None, feita=False, posicao=0, id=None):
        self.id = id
        self.tarefa_id = tarefa_id
        self.texto = texto
        self.feita = bool(feita)
        self.posicao = posicao

    def alternar(self):
        """Marca como feita ou, se já estiver, desmarca."""
        self.feita = not self.feita

    def para_dicionario(self):
        return {
            "id": self.id,
            "tarefa_id": self.tarefa_id,
            "texto": self.texto,
            "feita": self.feita,
            "posicao": self.posicao
        }
