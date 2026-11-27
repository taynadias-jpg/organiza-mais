from pathlib import Path
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from routes.materia_routes import materias_bp
from routes.subtarefa_routes import subtarefas_bp
from routes.tarefa_routes import tarefas_bp

PASTA_FRONTEND = Path(__file__).resolve().parent / "frontend"


def criar_app():
    # O próprio Flask entrega as páginas do site (pasta "frontend").
    # Assim basta rodar "python app.py" e abrir http://127.0.0.1:5000
    app = Flask(__name__, static_folder=str(PASTA_FRONTEND), static_url_path="")
    CORS(app)
    app.register_blueprint(tarefas_bp)
    app.register_blueprint(materias_bp)
    app.register_blueprint(subtarefas_bp)

    @app.get("/")
    def inicio():
        return send_from_directory(PASTA_FRONTEND, "index.html")

    @app.get("/api")
    def sobre_api():
        return jsonify({
            "mensagem": "API Agendaê funcionando!",
            "rotas": {
                "listar_tarefas": "GET /api/tarefas",
                "buscar_tarefa": "GET /api/tarefas/<id>",
                "cadastrar_tarefa": "POST /api/tarefas",
                "editar_tarefa": "PUT /api/tarefas/<id>",
                "concluir_ou_reabrir": "PATCH /api/tarefas/<id>/status",
                "excluir_tarefa": "DELETE /api/tarefas/<id>",
                "restaurar_tarefa": "POST /api/tarefas/restaurar",
                "adicionar_item_checklist": "POST /api/tarefas/<id>/subtarefas",
                "marcar_item_checklist": "PATCH /api/subtarefas/<id>",
                "excluir_item_checklist": "DELETE /api/subtarefas/<id>",
                "listar_materias": "GET /api/materias",
                "cadastrar_materia": "POST /api/materias",
                "editar_materia": "PUT /api/materias/<id>",
                "excluir_materia": "DELETE /api/materias/<id>",
                "restaurar_materia": "POST /api/materias/restaurar"
            }
        }), 200

    @app.errorhandler(404)
    def rota_nao_encontrada(_erro):
        if request.path.startswith("/api"):
            return jsonify({"erro": "Rota não encontrada."}), 404
        return send_from_directory(PASTA_FRONTEND, "404.html"), 404

    return app


app = criar_app()

if __name__ == "__main__":
    app.run(debug=True)
