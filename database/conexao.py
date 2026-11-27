from pathlib import Path
import os
import sqlite3

PASTA_ATUAL = Path(__file__).resolve().parent
CAMINHO_SCHEMA = PASTA_ATUAL / "schema.sql"

# Permite escolher outro arquivo de banco (usado nos testes automáticos).
if os.environ.get("AGENDAE_DB"):
    CAMINHO_BANCO = Path(os.environ["AGENDAE_DB"])
# Na Vercel, a pasta do projeto é somente leitura.
# Por isso, usamos /tmp, que permite gravar o banco durante a execução.
elif os.environ.get("VERCEL"):
    CAMINHO_BANCO = Path("/tmp") / "agendae.db"
else:
    CAMINHO_BANCO = PASTA_ATUAL / "agendae.db"


def conectar():
    """Abre uma conexão com o banco, com as linhas acessíveis pelo nome da coluna."""
    conexao = sqlite3.connect(CAMINHO_BANCO)
    conexao.row_factory = sqlite3.Row
    # O SQLite só respeita a chave estrangeira com esta opção ligada.
    conexao.execute("PRAGMA foreign_keys = ON")
    return conexao


def inicializar_banco():
    """Cria as tabelas, caso ainda não existam."""
    with conectar() as conexao:
        sql = CAMINHO_SCHEMA.read_text(encoding="utf-8")
        conexao.executescript(sql)
