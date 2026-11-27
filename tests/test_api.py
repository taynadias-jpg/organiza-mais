"""Testes automáticos da API. Para rodar: python -m pytest"""
import os
import sys
import tempfile
from pathlib import Path

# Usa um banco temporário, para os testes não mexerem no banco de verdade.
os.environ["AGENDAE_DB"] = str(Path(tempfile.mkdtemp()) / "teste.db")
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import app  # noqa: E402

cliente = app.test_client()


def nova_tarefa(**extra):
    dados = {"titulo": "Trabalho", "materia": "História", "data_entrega": "2026-12-01"}
    dados.update(extra)
    return cliente.post("/api/tarefas", json=dados)


def test_paginas_do_site_abrem():
    for pagina in ["/", "/tarefas.html", "/nova-tarefa.html", "/calendario.html",
                   "/materias.html", "/sobre.html", "/css/style.css", "/js/comum.js"]:
        assert cliente.get(pagina).status_code == 200, pagina
    assert cliente.get("/nao-existe").status_code == 404


def test_cadastrar_e_buscar_tarefa():
    resposta = nova_tarefa(prioridade="Alta", descricao="Capítulo 3")
    assert resposta.status_code == 201
    tarefa = resposta.get_json()
    assert tarefa["materia"] == "História"
    assert tarefa["status"] == "Pendente"
    assert tarefa["prioridade"] == "Alta"

    buscada = cliente.get(f"/api/tarefas/{tarefa['id']}").get_json()
    assert buscada["titulo"] == "Trabalho"
    assert any(t["id"] == tarefa["id"] for t in cliente.get("/api/tarefas").get_json())


def test_validacao_do_cadastro():
    assert nova_tarefa(titulo="").status_code == 400
    assert nova_tarefa(data_entrega="31/12/2026").status_code == 400
    assert nova_tarefa(prioridade="Urgente").status_code == 400
    assert cliente.post("/api/tarefas", data="texto").status_code == 400


def test_editar_concluir_e_excluir():
    tarefa = nova_tarefa().get_json()
    id = tarefa["id"]

    editada = cliente.put(f"/api/tarefas/{id}", json={
        "titulo": "Prova", "materia": "Matemática", "data_entrega": "2026-12-10",
        "prioridade": "Baixa", "status": "Pendente"
    })
    assert editada.status_code == 200
    assert editada.get_json()["materia"] == "Matemática"

    assert cliente.patch(f"/api/tarefas/{id}/status").get_json()["status"] == "Concluída"
    assert cliente.patch(f"/api/tarefas/{id}/status").get_json()["status"] == "Pendente"

    assert cliente.delete(f"/api/tarefas/{id}").status_code == 200
    assert cliente.get(f"/api/tarefas/{id}").status_code == 404
    assert cliente.delete(f"/api/tarefas/{id}").status_code == 404


def test_materias():
    criada = cliente.post("/api/materias", json={"nome": "Química", "cor": "#22aa66"})
    assert criada.status_code == 201
    id = criada.get_json()["id"]

    # Nome repetido (mesmo com letras diferentes) não pode.
    assert cliente.post("/api/materias", json={"nome": "química"}).status_code == 409
    assert cliente.post("/api/materias", json={"nome": "Física", "cor": "azul"}).status_code == 400

    # A tarefa usa a matéria que já existe, sem criar outra.
    nova_tarefa(materia="QUÍMICA")
    quimica = [m for m in cliente.get("/api/materias").get_json() if m["id"] == id][0]
    assert quimica["total_tarefas"] == 1
    assert quimica["tarefas_pendentes"] == 1

    # Matéria com tarefas não pode ser excluída.
    assert cliente.delete(f"/api/materias/{id}").status_code == 409

    editada = cliente.put(f"/api/materias/{id}", json={"nome": "Química Geral", "cor": "#000000"})
    assert editada.get_json()["nome"] == "Química Geral"

    vazia = cliente.post("/api/materias", json={"nome": "Artes"}).get_json()
    assert cliente.delete(f"/api/materias/{vazia['id']}").status_code == 200


def test_checklist_da_tarefa():
    tarefa = nova_tarefa(subtarefas=[
        {"texto": "Comprar isopor"}, {"texto": "  "}, {"texto": "Pintar", "feita": True}
    ]).get_json()
    # O item em branco é ignorado.
    assert [s["texto"] for s in tarefa["subtarefas"]] == ["Comprar isopor", "Pintar"]
    assert tarefa["subtarefas_feitas"] == 1
    id = tarefa["id"]
    primeira = tarefa["subtarefas"][0]

    # Marcar e desmarcar um item.
    assert cliente.patch(f"/api/subtarefas/{primeira['id']}").get_json()["feita"] is True
    assert cliente.patch(f"/api/subtarefas/{primeira['id']}").get_json()["feita"] is False

    # Adicionar um item direto pela rota do checklist.
    novo = cliente.post(f"/api/tarefas/{id}/subtarefas", json={"texto": "Colar"})
    assert novo.status_code == 201
    assert cliente.post(f"/api/tarefas/{id}/subtarefas", json={"texto": ""}).status_code == 400
    assert len(cliente.get(f"/api/tarefas/{id}").get_json()["subtarefas"]) == 3

    # Editar a tarefa mantendo um item, mudando outro e criando um novo.
    editada = cliente.put(f"/api/tarefas/{id}", json={
        "titulo": "Maquete", "materia": "Biologia", "data_entrega": "2026-12-01",
        "subtarefas": [{"id": primeira["id"], "texto": "Comprar isopor", "feita": True},
                       {"texto": "Apresentar"}]
    }).get_json()
    assert [(s["texto"], s["feita"]) for s in editada["subtarefas"]] == [
        ("Comprar isopor", True), ("Apresentar", False)]

    # Editar sem mandar o checklist não apaga os itens.
    sem_lista = cliente.put(f"/api/tarefas/{id}", json={
        "titulo": "Maquete", "materia": "Biologia", "data_entrega": "2026-12-01"}).get_json()
    assert len(sem_lista["subtarefas"]) == 2

    # Excluir um item.
    item = editada["subtarefas"][1]["id"]
    assert cliente.delete(f"/api/subtarefas/{item}").status_code == 200
    assert cliente.delete(f"/api/subtarefas/{item}").status_code == 404

    # Excluir a tarefa apaga o checklist junto (ON DELETE CASCADE).
    cliente.delete(f"/api/tarefas/{id}")
    assert cliente.patch(f"/api/subtarefas/{primeira['id']}").status_code == 404


def test_desfazer_exclusao():
    tarefa = nova_tarefa(titulo="Seminário", prioridade="Alta",
                         subtarefas=[{"texto": "Slides", "feita": True}]).get_json()
    cliente.delete(f"/api/tarefas/{tarefa['id']}")

    restaurada = cliente.post("/api/tarefas/restaurar", json=tarefa)
    assert restaurada.status_code == 201
    dados = restaurada.get_json()
    assert dados["id"] == tarefa["id"]
    assert dados["criada_em"] == tarefa["criada_em"]
    assert dados["prioridade"] == "Alta"
    assert [(s["texto"], s["feita"]) for s in dados["subtarefas"]] == [("Slides", True)]
    # Restaurar de novo não pode (ela já existe).
    assert cliente.post("/api/tarefas/restaurar", json=tarefa).status_code == 409

    materia = cliente.post("/api/materias", json={"nome": "Sociologia", "cor": "#123456"}).get_json()
    cliente.delete(f"/api/materias/{materia['id']}")
    volta = cliente.post("/api/materias/restaurar", json=materia)
    assert volta.status_code == 201
    assert volta.get_json()["id"] == materia["id"]
    assert cliente.post("/api/materias/restaurar", json=materia).status_code == 409
