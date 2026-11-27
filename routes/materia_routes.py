import re
from flask import Blueprint, jsonify, request
from daos.materia_dao import MateriaDAO
from models.materia import Materia

materias_bp = Blueprint("materias", __name__, url_prefix="/api/materias")
materia_dao = MateriaDAO()

# Uma cor no formato #RRGGBB, como #7656c8.
FORMATO_COR = re.compile(r"^#[0-9a-fA-F]{6}$")


def ler_dados_da_materia():
    dados = request.get_json(silent=True)
    if not isinstance(dados, dict):
        return None, "Envie os dados em formato JSON."

    nome = str(dados.get("nome", "")).strip()
    cor = str(dados.get("cor", Materia.COR_PADRAO)).strip() or Materia.COR_PADRAO

    if not nome:
        return None, "Informe o nome da matéria."
    if len(nome) > 80:
        return None, "O nome da matéria pode ter até 80 letras."
    if not FORMATO_COR.match(cor):
        return None, "Use a cor no formato #RRGGBB."
    return {"nome": nome, "cor": cor}, None


@materias_bp.get("")
def listar_materias():
    materias = materia_dao.listar_todas()
    return jsonify([m.para_dicionario() for m in materias]), 200


@materias_bp.post("")
def cadastrar_materia():
    dados, erro = ler_dados_da_materia()
    if erro:
        return jsonify({"erro": erro}), 400
    if materia_dao.buscar_por_nome(dados["nome"]):
        return jsonify({"erro": "Essa matéria já está cadastrada."}), 409

    materia = materia_dao.cadastrar(Materia(dados["nome"], dados["cor"]))
    return jsonify(materia.para_dicionario()), 201


@materias_bp.post("/restaurar")
def restaurar_materia():
    """Usado pelo botão "Desfazer": coloca de volta uma matéria excluída, com o mesmo id."""
    dados, erro = ler_dados_da_materia()
    if erro:
        return jsonify({"erro": erro}), 400
    id = request.get_json().get("id")
    if not isinstance(id, int) or id < 1:
        return jsonify({"erro": "Informe o id da matéria a restaurar."}), 400
    if materia_dao.buscar_por_id(id) or materia_dao.buscar_por_nome(dados["nome"]):
        return jsonify({"erro": "Essa matéria já existe."}), 409

    materia = materia_dao.cadastrar(Materia(dados["nome"], dados["cor"], id=id))
    return jsonify(materia.para_dicionario()), 201


@materias_bp.put("/<int:id>")
def atualizar_materia(id):
    materia = materia_dao.buscar_por_id(id)
    if not materia:
        return jsonify({"erro": "Matéria não encontrada."}), 404

    dados, erro = ler_dados_da_materia()
    if erro:
        return jsonify({"erro": erro}), 400
    outra = materia_dao.buscar_por_nome(dados["nome"])
    if outra and outra.id != id:
        return jsonify({"erro": "Já existe outra matéria com esse nome."}), 409

    materia.nome = dados["nome"]
    materia.cor = dados["cor"]
    materia_dao.atualizar(materia)
    return jsonify(materia.para_dicionario()), 200


@materias_bp.delete("/<int:id>")
def excluir_materia(id):
    materia = materia_dao.buscar_por_id(id)
    if not materia:
        return jsonify({"erro": "Matéria não encontrada."}), 404
    if materia.total_tarefas > 0:
        return jsonify({
            "erro": "Essa matéria ainda tem tarefas. Exclua ou mude as tarefas antes."
        }), 409

    materia_dao.excluir(id)
    return jsonify({"mensagem": "Matéria excluída."}), 200
