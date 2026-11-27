from database.conexao import conectar, inicializar_banco
from models.materia import Materia

# Busca as matérias já contando quantas tarefas cada uma tem.
SQL_MATERIAS = """
    SELECT m.id, m.nome, m.cor,
           COUNT(t.id) AS total_tarefas,
           COALESCE(SUM(t.status = 'Pendente'), 0) AS tarefas_pendentes
    FROM materias m
    LEFT JOIN tarefas t ON t.materia_id = m.id
"""


def _para_materia(registro):
    return Materia(
        id=registro["id"], nome=registro["nome"], cor=registro["cor"],
        total_tarefas=registro["total_tarefas"],
        tarefas_pendentes=registro["tarefas_pendentes"]
    )


class MateriaDAO:
    """Faz o cadastro, a consulta, a edição e a exclusão das matérias."""

    def __init__(self):
        inicializar_banco()

    def listar_todas(self):
        with conectar() as conexao:
            registros = conexao.execute(
                SQL_MATERIAS + " GROUP BY m.id ORDER BY m.nome COLLATE NOCASE"
            ).fetchall()
        return [_para_materia(r) for r in registros]

    def buscar_por_id(self, id):
        with conectar() as conexao:
            registro = conexao.execute(
                SQL_MATERIAS + " WHERE m.id = ? GROUP BY m.id", (id,)
            ).fetchone()
        return _para_materia(registro) if registro else None

    def buscar_por_nome(self, nome):
        # A comparação é feita no Python porque o SQLite só ignora
        # maiúsculas/minúsculas em letras sem acento ("Í" e "í" seriam diferentes).
        procurado = nome.strip().casefold()
        for materia in self.listar_todas():
            if materia.nome.casefold() == procurado:
                return materia
        return None

    def cadastrar(self, materia):
        with conectar() as conexao:
            cursor = conexao.execute(
                "INSERT INTO materias (id, nome, cor) VALUES (?, ?, ?)",
                # Com id vazio (None) o banco escolhe o próximo número sozinho.
                (materia.id, materia.nome, materia.cor)
            )
            materia.id = cursor.lastrowid
        return materia

    def buscar_ou_cadastrar(self, nome):
        """Usado no cadastro de tarefa: se a matéria não existe ainda, ela é criada."""
        existente = self.buscar_por_nome(nome)
        if existente:
            return existente
        return self.cadastrar(Materia(nome))

    def atualizar(self, materia):
        with conectar() as conexao:
            conexao.execute(
                "UPDATE materias SET nome = ?, cor = ? WHERE id = ?",
                (materia.nome, materia.cor, materia.id)
            )
        return materia

    def excluir(self, id):
        with conectar() as conexao:
            conexao.execute("DELETE FROM materias WHERE id = ?", (id,))
