from datetime import date
from flask import Blueprint, jsonify, request
from daos.materia_dao import MateriaDAO
from daos.tarefa_dao import TarefaDAO
from models.subtarefa import Subtarefa
from models.tarefa import Tarefa

tarefas_bp = Blueprint("tarefas", __name__, url_prefix="/api/tarefas")
tarefa_dao = TarefaDAO()
materia_dao = MateriaDAO()

MAXIMO_SUBTAREFAS = 30


def ler_subtarefas(dados):
    """Lê a lista do checklist enviada junto com a tarefa.

    Devolve (lista, None) ou (None, mensagem_de_erro). Se a lista não veio, devolve (None, None).
    """
    if "subtarefas" not in dados:
        return None, None
    itens = dados["subtarefas"]
    if not isinstance(itens, list):
        return None, "O checklist deve ser uma lista."
    if len(itens) > MAXIMO_SUBTAREFAS:
        return None, f"O checklist pode ter até {MAXIMO_SUBTAREFAS} itens."

    lista = []
    for item in itens:
        if not isinstance(item, dict):
            return None, "Cada item do checklist deve ter um texto."
        texto = str(item.get("texto", "")).strip()
        if not texto:
            continue  # ignora itens em branco
        if len(texto) > 120:
            return None, "Cada item do checklist pode ter até 120 letras."
        lista.append({"id": item.get("id"), "texto": texto, "feita": bool(item.get("feita", False))})
    return lista, None


def ler_dados_da_tarefa():
    """Lê e valida o JSON enviado pelo site.

    Devolve (dados, None) quando está tudo certo ou (None, mensagem_de_erro).
    """
    dados = request.get_json(silent=True)
    if not isinstance(dados, dict):
        return None, "Envie os dados em formato JSON."

    titulo = str(dados.get("titulo", "")).strip()
    materia = str(dados.get("materia", "")).strip()
    data_entrega = str(dados.get("data_entrega", "")).strip()
    descricao = str(dados.get("descricao", "")).strip()
    prioridade = str(dados.get("prioridade", "Média")).strip() or "Média"
    status = str(dados.get("status", "Pendente")).strip() or "Pendente"

    if not titulo or not materia or not data_entrega:
        return None, "Preencha titulo, materia e data_entrega."
    if len(titulo) > 120 or len(materia) > 80:
        return None, "O título pode ter até 120 letras e a matéria até 80."
    try:
        date.fromisoformat(data_entrega)
    except ValueError:
        return None, "Use a data no formato AAAA-MM-DD."
    if prioridade not in Tarefa.PRIORIDADES_VALIDAS:
        return None, "A prioridade deve ser Baixa, Média ou Alta."
    if status not in Tarefa.STATUS_VALIDOS:
        return None, "O status deve ser Pendente ou Concluída."
    subtarefas, erro = ler_subtarefas(dados)
    if erro:
        return None, erro

    return {
        "titulo": titulo, "materia": materia, "data_entrega": data_entrega,
        "descricao": descricao, "prioridade": prioridade, "status": status,
        "subtarefas": subtarefas
    }, None


@tarefas_bp.get("")
def listar_tarefas():
    tarefas = tarefa_dao.listar_todas()
    return jsonify([t.para_dicionario() for t in tarefas]), 200


@tarefas_bp.get("/<int:id>")
def buscar_tarefa(id):
    tarefa = tarefa_dao.buscar_por_id(id)
    if not tarefa:
        return jsonify({"erro": "Tarefa não encontrada."}), 404
    return jsonify(tarefa.para_dicionario()), 200


@tarefas_bp.post("")
def cadastrar_tarefa():
    dados, erro = ler_dados_da_tarefa()
    if erro:
        return jsonify({"erro": erro}), 400

    materia = materia_dao.buscar_ou_cadastrar(dados["materia"])
    tarefa = Tarefa(
        titulo=dados["titulo"], materia_id=materia.id,
        data_entrega=dados["data_entrega"], descricao=dados["descricao"],
        prioridade=dados["prioridade"], status=dados["status"]
    )
    tarefa.subtarefas = [Subtarefa(i["texto"], feita=i["feita"]) for i in dados["subtarefas"] or []]
    salva = tarefa_dao.cadastrar(tarefa)
    return jsonify(salva.para_dicionario()), 201


@tarefas_bp.post("/restaurar")
def restaurar_tarefa():
    """Usado pelo botão "Desfazer": recebe a tarefa excluída e coloca de volta."""
    corpo = request.get_json(silent=True)
    dados, erro = ler_dados_da_tarefa()
    if erro:
        return jsonify({"erro": erro}), 400
    id = corpo.get("id")
    if not isinstance(id, int) or id < 1:
        return jsonify({"erro": "Informe o id da tarefa a restaurar."}), 400
    if tarefa_dao.buscar_por_id(id):
        return jsonify({"erro": "Essa tarefa já existe."}), 409

    materia = materia_dao.buscar_ou_cadastrar(dados["materia"])
    tarefa = Tarefa(
        id=id, titulo=dados["titulo"], materia_id=materia.id,
        data_entrega=dados["data_entrega"], descricao=dados["descricao"],
        prioridade=dados["prioridade"], status=dados["status"],
        criada_em=corpo.get("criada_em")
    )
    tarefa.subtarefas = [
        Subtarefa(i["texto"], feita=i["feita"], posicao=n)
        for n, i in enumerate(dados["subtarefas"] or [], start=1)
    ]
    restaurada = tarefa_dao.restaurar(tarefa)
    return jsonify(restaurada.para_dicionario()), 201


@tarefas_bp.put("/<int:id>")
def atualizar_tarefa(id):
    tarefa = tarefa_dao.buscar_por_id(id)
    if not tarefa:
        return jsonify({"erro": "Tarefa não encontrada."}), 404

    dados, erro = ler_dados_da_tarefa()
    if erro:
        return jsonify({"erro": erro}), 400

    materia = materia_dao.buscar_ou_cadastrar(dados["materia"])
    tarefa.titulo = dados["titulo"]
    tarefa.materia_id = materia.id
    tarefa.data_entrega = dados["data_entrega"]
    tarefa.descricao = dados["descricao"]
    tarefa.prioridade = dados["prioridade"]
    tarefa.status = dados["status"]
    tarefa_dao.atualizar(tarefa)
    # O checklist só muda se ele veio junto (o formulário sempre manda).
    if dados["subtarefas"] is not None:
        tarefa_dao.subtarefa_dao.substituir_da_tarefa(id, dados["subtarefas"])
    atualizada = tarefa_dao.buscar_por_id(id)
    return jsonify(atualizada.para_dicionario()), 200


@tarefas_bp.patch("/<int:id>/status")
def alternar_status(id):
    """Marca a tarefa como concluída ou, se já estiver, volta para pendente."""
    tarefa = tarefa_dao.buscar_por_id(id)
    if not tarefa:
        return jsonify({"erro": "Tarefa não encontrada."}), 404

    if tarefa.status == "Pendente":
        tarefa.concluir()
    else:
        tarefa.reabrir()
    atualizada = tarefa_dao.atualizar(tarefa)
    return jsonify(atualizada.para_dicionario()), 200


@tarefas_bp.delete("/<int:id>")
def excluir_tarefa(id):
    if not tarefa_dao.buscar_por_id(id):
        return jsonify({"erro": "Tarefa não encontrada."}), 404
    tarefa_dao.excluir(id)
    return jsonify({"mensagem": "Tarefa excluída."}), 200
