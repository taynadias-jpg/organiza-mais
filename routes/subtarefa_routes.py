from flask import Blueprint, jsonify, request
from daos.subtarefa_dao import SubtarefaDAO
from daos.tarefa_dao import TarefaDAO
from models.subtarefa import Subtarefa

subtarefas_bp = Blueprint("subtarefas", __name__, url_prefix="/api")
subtarefa_dao = SubtarefaDAO()
tarefa_dao = TarefaDAO()


@subtarefas_bp.post("/tarefas/<int:tarefa_id>/subtarefas")
def adicionar_subtarefa(tarefa_id):
    tarefa = tarefa_dao.buscar_por_id(tarefa_id)
    if not tarefa:
        return jsonify({"erro": "Tarefa não encontrada."}), 404

    dados = request.get_json(silent=True)
    if not isinstance(dados, dict):
        return jsonify({"erro": "Envie os dados em formato JSON."}), 400
    texto = str(dados.get("texto", "")).strip()
    if not texto:
        return jsonify({"erro": "Escreva o item do checklist."}), 400
    if len(texto) > 120:
        return jsonify({"erro": "O item pode ter até 120 letras."}), 400
    if len(tarefa.subtarefas) >= 30:
        return jsonify({"erro": "O checklist pode ter até 30 itens."}), 400

    subtarefa = subtarefa_dao.cadastrar(Subtarefa(texto, tarefa_id))
    return jsonify(subtarefa.para_dicionario()), 201


@subtarefas_bp.patch("/subtarefas/<int:id>")
def alternar_subtarefa(id):
    """Marca o item como feito ou, se já estiver, desmarca."""
    subtarefa = subtarefa_dao.buscar_por_id(id)
    if not subtarefa:
        return jsonify({"erro": "Item não encontrado."}), 404
    subtarefa.alternar()
    subtarefa_dao.atualizar(subtarefa)
    return jsonify(subtarefa.para_dicionario()), 200


@subtarefas_bp.delete("/subtarefas/<int:id>")
def excluir_subtarefa(id):
    if not subtarefa_dao.buscar_por_id(id):
        return jsonify({"erro": "Item não encontrado."}), 404
    subtarefa_dao.excluir(id)
    return jsonify({"mensagem": "Item excluído."}), 200
