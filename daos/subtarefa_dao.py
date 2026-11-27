from database.conexao import conectar, inicializar_banco
from models.subtarefa import Subtarefa


def _para_subtarefa(registro):
    return Subtarefa(
        id=registro["id"], tarefa_id=registro["tarefa_id"], texto=registro["texto"],
        feita=registro["feita"], posicao=registro["posicao"]
    )


class SubtarefaDAO:
    """Faz o cadastro, a consulta, a edição e a exclusão dos itens do checklist."""

    def __init__(self):
        inicializar_banco()

    def listar_por_tarefa(self, tarefa_id):
        with conectar() as conexao:
            registros = conexao.execute(
                "SELECT * FROM subtarefas WHERE tarefa_id = ? ORDER BY posicao, id",
                (tarefa_id,)
            ).fetchall()
        return [_para_subtarefa(r) for r in registros]

    def listar_agrupadas(self):
        """Busca todas de uma vez e separa por tarefa: {tarefa_id: [subtarefas]}."""
        with conectar() as conexao:
            registros = conexao.execute(
                "SELECT * FROM subtarefas ORDER BY tarefa_id, posicao, id"
            ).fetchall()
        grupos = {}
        for registro in registros:
            grupos.setdefault(registro["tarefa_id"], []).append(_para_subtarefa(registro))
        return grupos

    def buscar_por_id(self, id):
        with conectar() as conexao:
            registro = conexao.execute("SELECT * FROM subtarefas WHERE id = ?", (id,)).fetchone()
        return _para_subtarefa(registro) if registro else None

    def cadastrar(self, subtarefa):
        with conectar() as conexao:
            # O novo item vai para o fim da lista.
            if not subtarefa.posicao:
                ultima = conexao.execute(
                    "SELECT COALESCE(MAX(posicao), 0) FROM subtarefas WHERE tarefa_id = ?",
                    (subtarefa.tarefa_id,)
                ).fetchone()[0]
                subtarefa.posicao = ultima + 1
            cursor = conexao.execute(
                "INSERT INTO subtarefas (tarefa_id, texto, feita, posicao) VALUES (?, ?, ?, ?)",
                (subtarefa.tarefa_id, subtarefa.texto, int(subtarefa.feita), subtarefa.posicao)
            )
            subtarefa.id = cursor.lastrowid
        return subtarefa

    def atualizar(self, subtarefa):
        with conectar() as conexao:
            conexao.execute(
                "UPDATE subtarefas SET texto = ?, feita = ?, posicao = ? WHERE id = ?",
                (subtarefa.texto, int(subtarefa.feita), subtarefa.posicao, subtarefa.id)
            )
        return subtarefa

    def excluir(self, id):
        with conectar() as conexao:
            conexao.execute("DELETE FROM subtarefas WHERE id = ?", (id,))

    def substituir_da_tarefa(self, tarefa_id, itens):
        """Deixa o checklist da tarefa igual à lista recebida do formulário.

        Itens com id são atualizados, itens sem id são criados
        e os que não vieram na lista são apagados.
        """
        atuais = {s.id: s for s in self.listar_por_tarefa(tarefa_id)}
        ids_mantidos = set()
        for posicao, item in enumerate(itens, start=1):
            existente = atuais.get(item.get("id"))
            if existente:
                existente.texto = item["texto"]
                existente.feita = item["feita"]
                existente.posicao = posicao
                self.atualizar(existente)
                ids_mantidos.add(existente.id)
            else:
                self.cadastrar(Subtarefa(item["texto"], tarefa_id, item["feita"], posicao))
        for id in atuais:
            if id not in ids_mantidos:
                self.excluir(id)
