from database.conexao import conectar, inicializar_banco
from daos.subtarefa_dao import SubtarefaDAO
from models.subtarefa import Subtarefa
from models.tarefa import Tarefa

# Junta a tarefa com o nome e a cor da sua matéria.
SQL_TAREFAS = """
    SELECT t.id, t.titulo, t.materia_id, t.descricao, t.data_entrega,
           t.prioridade, t.status, t.criada_em,
           m.nome AS materia, m.cor AS cor
    FROM tarefas t
    JOIN materias m ON m.id = t.materia_id
"""


def _para_tarefa(registro):
    return Tarefa(
        id=registro["id"], titulo=registro["titulo"],
        materia_id=registro["materia_id"], materia=registro["materia"],
        cor=registro["cor"], descricao=registro["descricao"] or "",
        data_entrega=registro["data_entrega"], prioridade=registro["prioridade"],
        status=registro["status"], criada_em=registro["criada_em"]
    )


class TarefaDAO:
    """Faz o cadastro, a consulta, a edição e a exclusão das tarefas no banco."""

    def __init__(self):
        inicializar_banco()
        self.subtarefa_dao = SubtarefaDAO()

    def listar_todas(self):
        with conectar() as conexao:
            registros = conexao.execute(
                SQL_TAREFAS + " ORDER BY t.data_entrega, t.id"
            ).fetchall()
        tarefas = [_para_tarefa(r) for r in registros]
        # Busca todos os checklists de uma vez (em vez de uma consulta por tarefa).
        grupos = self.subtarefa_dao.listar_agrupadas()
        for tarefa in tarefas:
            tarefa.subtarefas = grupos.get(tarefa.id, [])
        return tarefas

    def buscar_por_id(self, id):
        with conectar() as conexao:
            registro = conexao.execute(
                SQL_TAREFAS + " WHERE t.id = ?", (id,)
            ).fetchone()
        if not registro:
            return None
        tarefa = _para_tarefa(registro)
        tarefa.subtarefas = self.subtarefa_dao.listar_por_tarefa(id)
        return tarefa

    def cadastrar(self, tarefa):
        with conectar() as conexao:
            cursor = conexao.execute(
                """INSERT INTO tarefas
                   (titulo, materia_id, descricao, data_entrega, prioridade, status)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (tarefa.titulo, tarefa.materia_id, tarefa.descricao,
                 tarefa.data_entrega, tarefa.prioridade, tarefa.status)
            )
            tarefa.id = cursor.lastrowid
        for posicao, subtarefa in enumerate(tarefa.subtarefas, start=1):
            subtarefa.tarefa_id = tarefa.id
            subtarefa.posicao = posicao
            self.subtarefa_dao.cadastrar(subtarefa)
        # Busca de novo para trazer o nome da matéria e a data de criação.
        return self.buscar_por_id(tarefa.id)

    def restaurar(self, tarefa):
        """Coloca de volta uma tarefa excluída, com o mesmo id e os mesmos dados (botão Desfazer)."""
        with conectar() as conexao:
            conexao.execute(
                """INSERT INTO tarefas
                   (id, titulo, materia_id, descricao, data_entrega, prioridade, status, criada_em)
                   VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now', 'localtime')))""",
                (tarefa.id, tarefa.titulo, tarefa.materia_id, tarefa.descricao,
                 tarefa.data_entrega, tarefa.prioridade, tarefa.status, tarefa.criada_em)
            )
        for subtarefa in tarefa.subtarefas:
            subtarefa.tarefa_id = tarefa.id
            self.subtarefa_dao.cadastrar(subtarefa)
        return self.buscar_por_id(tarefa.id)

    def atualizar(self, tarefa):
        with conectar() as conexao:
            conexao.execute(
                """UPDATE tarefas
                   SET titulo = ?, materia_id = ?, descricao = ?,
                       data_entrega = ?, prioridade = ?, status = ?
                   WHERE id = ?""",
                (tarefa.titulo, tarefa.materia_id, tarefa.descricao,
                 tarefa.data_entrega, tarefa.prioridade, tarefa.status, tarefa.id)
            )
        return self.buscar_por_id(tarefa.id)

    def excluir(self, id):
        # As subtarefas são apagadas junto pelo ON DELETE CASCADE do banco.
        with conectar() as conexao:
            conexao.execute("DELETE FROM tarefas WHERE id = ?", (id,))
