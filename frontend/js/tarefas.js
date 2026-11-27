// Página Tarefas: lista com busca, filtros, ordenação e ações.

const lista = document.getElementById("lista-tarefas");
const contador = document.getElementById("contador");
const filtroTexto = document.getElementById("filtro-texto");
const filtroMateria = document.getElementById("filtro-materia");
const filtroPrioridade = document.getElementById("filtro-prioridade");
const ordem = document.getElementById("ordem");
const abas = document.querySelectorAll("#abas-status button");

let tarefas = [];
// Outras páginas podem abrir esta já filtrada:
// tarefas.html?status=atrasadas  ou  tarefas.html?materia=2
const parametros = new URLSearchParams(location.search);
let statusEscolhido = parametros.get("status") || "todas";
let materiaInicial = parametros.get("materia") || "";

const PESO_PRIORIDADE = { "Alta": 0, "Média": 1, "Baixa": 2 };

function passaNoFiltro(tarefa) {
    const termo = filtroTexto.value.trim().toLowerCase();
    if (termo) {
        const textoDaTarefa = (tarefa.titulo + " " + tarefa.materia + " " + tarefa.descricao).toLowerCase();
        if (!textoDaTarefa.includes(termo)) return false;
    }
    if (filtroMateria.value && String(tarefa.materia_id) !== filtroMateria.value) return false;
    if (filtroPrioridade.value && tarefa.prioridade !== filtroPrioridade.value) return false;

    if (statusEscolhido === "pendentes") return tarefa.status === "Pendente";
    if (statusEscolhido === "concluidas") return tarefa.status === "Concluída";
    if (statusEscolhido === "atrasadas") return estaAtrasada(tarefa);
    return true;
}

function ordenar(a, b) {
    if (ordem.value === "prioridade") {
        return PESO_PRIORIDADE[a.prioridade] - PESO_PRIORIDADE[b.prioridade]
            || a.data_entrega.localeCompare(b.data_entrega);
    }
    if (ordem.value === "recentes") return b.id - a.id;
    if (ordem.value === "titulo") return a.titulo.localeCompare(b.titulo, "pt-BR");
    // Padrão: pendentes primeiro, depois pela data de entrega.
    if (a.status !== b.status) return a.status === "Pendente" ? -1 : 1;
    return a.data_entrega.localeCompare(b.data_entrega);
}

// animar = true faz os cartões aparecerem um a um (só quando a lista muda de verdade).
function mostrarTarefas(animar = false) {
    abas.forEach(aba => aba.classList.toggle("ativo", aba.dataset.status === statusEscolhido));

    const encontradas = tarefas.filter(passaNoFiltro).sort(ordenar);
    lista.replaceChildren();
    contador.textContent = encontradas.length + " de " + tarefas.length + " tarefa(s)";

    if (encontradas.length === 0) {
        lista.appendChild(tarefas.length === 0
            ? mensagemVazia("Nenhuma tarefa cadastrada ainda. Clique em “Nova tarefa” para começar.", "📝")
            : mensagemVazia("Nenhuma tarefa encontrada com esses filtros.", "🔍"));
        return;
    }
    encontradas.forEach(tarefa => lista.appendChild(criarCardTarefa(tarefa, carregarTarefas)));
    if (animar) animarEntrada(lista);
}

function preencherMaterias() {
    // Monta a lista de matérias a partir das próprias tarefas.
    const escolhida = filtroMateria.value || materiaInicial;
    materiaInicial = "";
    const materias = new Map();
    tarefas.forEach(t => materias.set(String(t.materia_id), t.materia));

    filtroMateria.replaceChildren(new Option("Todas as matérias", ""));
    [...materias.entries()]
        .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"))
        .forEach(([id, nome]) => filtroMateria.appendChild(new Option(nome, id)));
    if (materias.has(escolhida)) filtroMateria.value = escolhida;
}

let primeiraCarga = true;

async function carregarTarefas() {
    if (primeiraCarga) mostrarCarregando(lista, 4);
    try {
        tarefas = await chamarApi("/tarefas");
        preencherMaterias();
        mostrarTarefas(primeiraCarga);
    } catch (erro) {
        lista.replaceChildren(mensagemVazia(erro.message, "🔌"));
    }
    primeiraCarga = false;
}

abas.forEach(aba => aba.addEventListener("click", () => {
    statusEscolhido = aba.dataset.status;
    mostrarTarefas(true);
}));
filtroTexto.addEventListener("input", () => mostrarTarefas());
[filtroMateria, filtroPrioridade, ordem].forEach(campo => campo.addEventListener("change", () => mostrarTarefas(true)));

carregarTarefas();
