// Página Calendário: mostra as entregas de cada dia do mês.

const calendario = document.getElementById("calendario");
const nomeMes = document.getElementById("nome-mes");
const tituloDia = document.getElementById("titulo-dia");
const tarefasDia = document.getElementById("tarefas-dia");
const linkNova = document.getElementById("link-nova");

const DIAS_DA_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const MAXIMO_POR_DIA = 3;

let tarefas = [];
let mesVisivel = new Date(hoje().getFullYear(), hoje().getMonth(), 1);
let diaSelecionado = paraTextoData(hoje());

function tarefasDoDia(textoData) {
    return tarefas.filter(t => t.data_entrega === textoData);
}

function desenharCalendario() {
    const textoMes = mesVisivel.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    nomeMes.textContent = textoMes.charAt(0).toUpperCase() + textoMes.slice(1);
    calendario.replaceChildren();
    DIAS_DA_SEMANA.forEach(nome => calendario.appendChild(criar("div", "dia-semana", nome)));

    // Começa no domingo da semana em que o mês começa.
    const inicio = new Date(mesVisivel);
    inicio.setDate(1 - mesVisivel.getDay());
    const textoHoje = paraTextoData(hoje());

    for (let i = 0; i < 42; i++) {
        const data = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i);
        // Não mostra a sexta semana se ela for toda do mês seguinte.
        if (i === 35 && data.getMonth() !== mesVisivel.getMonth()) break;

        const textoData = paraTextoData(data);
        const dia = criar("div", "dia");
        if (data.getMonth() !== mesVisivel.getMonth()) dia.classList.add("fora");
        if (textoData === textoHoje) dia.classList.add("hoje");
        if (textoData === diaSelecionado) dia.classList.add("selecionado");
        dia.tabIndex = 0;
        dia.setAttribute("role", "button");
        dia.setAttribute("aria-label", data.toLocaleDateString("pt-BR"));

        dia.appendChild(criar("div", "numero", String(data.getDate())));
        const doDia = tarefasDoDia(textoData);
        doDia.slice(0, MAXIMO_POR_DIA).forEach(tarefa => {
            const item = criar("div", "item", tarefa.titulo);
            if (tarefa.status === "Concluída") item.classList.add("feita");
            item.style.setProperty("--cor", tarefa.cor);
            item.title = tarefa.titulo + " (" + tarefa.materia + ")";
            dia.appendChild(item);
        });
        if (doDia.length > MAXIMO_POR_DIA) {
            dia.appendChild(criar("div", "mais", "+" + (doDia.length - MAXIMO_POR_DIA) + " mais"));
        }

        const escolher = () => {
            diaSelecionado = textoData;
            desenharCalendario();
            mostrarDiaSelecionado();
        };
        dia.addEventListener("click", escolher);
        dia.addEventListener("keydown", evento => {
            if (evento.key === "Enter" || evento.key === " ") {
                evento.preventDefault();
                escolher();
            }
        });
        calendario.appendChild(dia);
    }
}

function mostrarDiaSelecionado() {
    const data = lerData(diaSelecionado);
    tituloDia.textContent = "Tarefas de " + data.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
    linkNova.href = "nova-tarefa.html?data=" + diaSelecionado;

    tarefasDia.replaceChildren();
    const doDia = tarefasDoDia(diaSelecionado);
    if (doDia.length === 0) {
        tarefasDia.appendChild(mensagemVazia("Nenhuma entrega neste dia.", "🌤️"));
        return;
    }
    doDia.forEach(tarefa => tarefasDia.appendChild(criarCardTarefa(tarefa, carregarTarefas)));
    animarEntrada(tarefasDia);
}

function mudarMes(quantidade) {
    mesVisivel = new Date(mesVisivel.getFullYear(), mesVisivel.getMonth() + quantidade, 1);
    desenharCalendario();
    // O calendário desliza para o lado que a pessoa foi.
    calendario.classList.remove("indo-frente", "indo-tras");
    void calendario.offsetWidth;
    calendario.classList.add(quantidade > 0 ? "indo-frente" : "indo-tras");
}

async function carregarTarefas() {
    try {
        tarefas = await chamarApi("/tarefas");
    } catch (erro) {
        avisar(erro.message, "erro");
    }
    desenharCalendario();
    mostrarDiaSelecionado();
}

document.getElementById("mes-anterior").addEventListener("click", () => mudarMes(-1));
document.getElementById("mes-seguinte").addEventListener("click", () => mudarMes(1));
document.getElementById("mes-atual").addEventListener("click", () => {
    mesVisivel = new Date(hoje().getFullYear(), hoje().getMonth(), 1);
    diaSelecionado = paraTextoData(hoje());
    desenharCalendario();
    mostrarDiaSelecionado();
});

carregarTarefas();
