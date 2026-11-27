// Página Nova tarefa: cadastra uma tarefa ou edita uma existente.
// Para editar, a página é aberta assim: nova-tarefa.html?id=3

const formulario = document.getElementById("form-tarefa");
const botaoSalvar = document.getElementById("botao-salvar");
const parametros = new URLSearchParams(location.search);
const idEditando = parametros.get("id");

const campos = {
    titulo: document.getElementById("titulo"),
    materia: document.getElementById("materia"),
    data_entrega: document.getElementById("data_entrega"),
    prioridade: document.getElementById("prioridade"),
    status: document.getElementById("status"),
    descricao: document.getElementById("descricao")
};

async function carregarSugestoesDeMaterias() {
    try {
        const materias = await chamarApi("/materias");
        const lista = document.getElementById("lista-materias");
        materias.forEach(m => lista.appendChild(new Option(m.nome)));
    } catch (erro) {
        // Sem sugestões, a pessoa ainda pode digitar a matéria normalmente.
    }
}

// Nomes que aparecem na janela de confirmação.
const NOMES_DOS_CAMPOS = {
    titulo: "Nome", materia: "Matéria", data_entrega: "Entrega",
    prioridade: "Prioridade", status: "Situação", descricao: "Descrição"
};

// Guarda como a tarefa estava antes, para mostrar o que mudou.
let tarefaOriginal = null;

// ---------- Checklist do formulário ----------

const listaChecklist = document.getElementById("checklist-form");
const campoNovoItem = document.getElementById("novo-item");
// Itens do checklist enquanto a pessoa edita: [{ id, texto, feita }]
let itensChecklist = [];

function desenharChecklist() {
    listaChecklist.replaceChildren();
    itensChecklist.forEach((item, posicao) => {
        const linha = criar("li");
        const marcar = criar("input");
        marcar.type = "checkbox";
        marcar.checked = item.feita;
        marcar.setAttribute("aria-label", "Feito");
        marcar.addEventListener("change", () => item.feita = marcar.checked);

        const texto = criar("input");
        texto.value = item.texto;
        texto.maxLength = 120;
        texto.setAttribute("aria-label", "Item " + (posicao + 1));
        texto.addEventListener("input", () => item.texto = texto.value);
        // Enter dentro de um item não envia o formulário.
        texto.addEventListener("keydown", e => { if (e.key === "Enter") e.preventDefault(); });

        const remover = criar("button", "checklist-remover", "×");
        remover.type = "button";
        remover.setAttribute("aria-label", "Remover item");
        remover.addEventListener("click", async () => {
            linha.classList.add("saindo");
            await esperar(250);
            itensChecklist.splice(itensChecklist.indexOf(item), 1);
            desenharChecklist();
        });

        linha.append(marcar, texto, remover);
        listaChecklist.appendChild(linha);
    });
}

function adicionarItem() {
    const texto = campoNovoItem.value.trim();
    if (!texto) {
        marcarCampoComErro(campoNovoItem);
        return;
    }
    if (itensChecklist.length >= 30) {
        avisar("O checklist pode ter até 30 itens.", "erro");
        return;
    }
    itensChecklist.push({ id: null, texto, feita: false });
    desenharChecklist();
    listaChecklist.lastChild.classList.add("entrando");
    campoNovoItem.value = "";
    campoNovoItem.focus();
}

document.getElementById("botao-novo-item").addEventListener("click", adicionarItem);
campoNovoItem.addEventListener("keydown", evento => {
    if (evento.key === "Enter") {
        evento.preventDefault(); // não envia o formulário
        adicionarItem();
    }
});

// Resumo do checklist para a janela de confirmação, ex.: "3 itens (1 feito)".
function resumirChecklist(itens) {
    if (itens.length === 0) return "sem itens";
    const feitos = itens.filter(i => i.feita).length;
    return itens.length + (itens.length === 1 ? " item" : " itens") + " (" + feitos + (feitos === 1 ? " feito)" : " feitos)");
}

function checklistLimpo() {
    return itensChecklist
        .map(i => ({ id: i.id, texto: i.texto.trim(), feita: i.feita }))
        .filter(i => i.texto);
}

// ---------- Edição ----------

async function prepararEdicao() {
    document.title = "Agendaê | Editar tarefa";
    document.getElementById("etiqueta-form").textContent = "Editando atividade";
    document.getElementById("titulo-pagina").innerHTML = "Editar <span>tarefa</span>";
    botaoSalvar.textContent = "Salvar alterações";

    try {
        const tarefa = await chamarApi("/tarefas/" + idEditando);
        tarefaOriginal = {};
        Object.keys(campos).forEach(nome => {
            campos[nome].value = tarefa[nome];
            tarefaOriginal[nome] = String(tarefa[nome] || "").trim();
        });
        tarefaOriginal.subtarefas = tarefa.subtarefas.map(s => ({ id: s.id, texto: s.texto, feita: s.feita }));
        itensChecklist = tarefa.subtarefas.map(s => ({ id: s.id, texto: s.texto, feita: s.feita }));
        desenharChecklist();
    } catch (erro) {
        avisar(erro.message, "erro");
        botaoSalvar.disabled = true;
    }
}

function lerFormulario() {
    const dados = {};
    Object.keys(campos).forEach(nome => dados[nome] = campos[nome].value.trim());
    dados.subtarefas = checklistLimpo();
    return dados;
}

// Compara o formulário com a tarefa original e lista o que mudou.
function listarMudancas(dados) {
    if (!tarefaOriginal) return [];
    const mudancas = Object.keys(campos)
        .filter(nome => dados[nome] !== tarefaOriginal[nome])
        .map(nome => {
            const formatar = nome === "data_entrega" ? valor => valor && formatarData(valor) : valor => valor;
            return { campo: NOMES_DOS_CAMPOS[nome], antes: formatar(tarefaOriginal[nome]), depois: formatar(dados[nome]) };
        });

    if (JSON.stringify(dados.subtarefas) !== JSON.stringify(tarefaOriginal.subtarefas)) {
        const antes = resumirChecklist(tarefaOriginal.subtarefas);
        let depois = resumirChecklist(dados.subtarefas);
        if (antes === depois) depois += ", com itens editados";
        mudancas.push({ campo: "Checklist", antes, depois });
    }
    return mudancas;
}

// Ao cancelar uma edição com coisas alteradas, pergunta antes de jogar fora.
document.querySelector(".acoes-form a").addEventListener("click", async evento => {
    if (!idEditando || listarMudancas(lerFormulario()).length === 0) return;
    evento.preventDefault();
    const descartar = await confirmar({
        titulo: "Descartar alterações?",
        mensagem: "Você mudou esta tarefa, mas ainda não salvou. Se sair agora, as mudanças serão perdidas.",
        textoBotao: "Sim, descartar"
    });
    if (descartar) location.href = "tarefas.html";
});

formulario.addEventListener("submit", async evento => {
    evento.preventDefault();

    // Se a pessoa escreveu um item e esqueceu de clicar em "Adicionar", entra também.
    if (campoNovoItem.value.trim()) adicionarItem();
    const dados = lerFormulario();

    const faltando = ["titulo", "materia", "data_entrega"].filter(nome => !dados[nome]);
    if (faltando.length > 0) {
        faltando.forEach(nome => marcarCampoComErro(campos[nome]));
        campos[faltando[0]].focus();
        avisar("Preencha os campos marcados em vermelho.", "erro");
        return;
    }

    if (idEditando) {
        const mudancas = listarMudancas(dados);
        if (mudancas.length === 0) {
            avisar("Você não mudou nada nesta tarefa.", "info");
            return;
        }
        const salvar = await confirmar({
            tipo: "edicao",
            titulo: "Salvar alterações?",
            mensagem: 'A tarefa "' + tarefaOriginal.titulo + '" vai ficar assim:',
            mudancas: mudancas
        });
        if (!salvar) return;
    }

    const textoOriginal = botaoSalvar.textContent;
    botaoSalvar.disabled = true;
    botaoSalvar.classList.add("girando");
    botaoSalvar.textContent = "Salvando...";
    try {
        if (idEditando) {
            await chamarApi("/tarefas/" + idEditando, "PUT", dados);
            avisar("Tarefa atualizada!");
        } else {
            await chamarApi("/tarefas", "POST", dados);
            avisar("Tarefa cadastrada com sucesso!");
        }
        botaoSalvar.classList.remove("girando");
        botaoSalvar.classList.add("salvo");
        botaoSalvar.textContent = "✓ Salvo!";
        // Espera um pouquinho para a pessoa ver o aviso e volta para a lista.
        setTimeout(() => location.href = "tarefas.html", 900);
    } catch (erro) {
        avisar(erro.message, "erro");
        botaoSalvar.classList.remove("girando");
        botaoSalvar.textContent = textoOriginal;
        botaoSalvar.disabled = false;
    }
});

carregarSugestoesDeMaterias();
if (idEditando) {
    prepararEdicao();
} else {
    // O calendário pode abrir esta página com o dia já escolhido: ?data=2026-11-30
    campos.data_entrega.value = parametros.get("data") || paraTextoData(hoje());
}
