// Página Início: resumo, progresso, próximas entregas e atrasadas.

function preencherMiniLista(lista, tarefas, textoVazio) {
    lista.replaceChildren();
    if (tarefas.length === 0) {
        const vazio = criar("li", "vazio");
        vazio.append(criar("span", "vazio-icone", lista.id === "lista-atrasadas" ? "🎉" : "🌤️"), criar("p", "", textoVazio));
        lista.appendChild(vazio);
        return;
    }
    tarefas.forEach(tarefa => {
        const item = criar("li");
        const nome = criar("span");
        const bolinha = criar("span", "bolinha");
        bolinha.style.setProperty("--cor", tarefa.cor);
        const link = criar("a", "", tarefa.titulo);
        link.href = "nova-tarefa.html?id=" + tarefa.id;
        nome.append(bolinha, link, criar("span", "quando", " · " + tarefa.materia));
        item.append(nome, criar("span", "quando", descreverPrazo(tarefa).texto));
        lista.appendChild(item);
    });
    animarEntrada(lista);
}

// Junta partes de frase: ["a", "b", "c"] vira "a, b e c".
function juntarFrase(partes) {
    if (partes.length <= 1) return partes.join("");
    return partes.slice(0, -1).join(", ") + " e " + partes[partes.length - 1];
}

function plural(quantidade, singular, pluralTexto) {
    return quantidade + " " + (quantidade === 1 ? singular : pluralTexto);
}

// Lembrete que aparece no topo ao abrir o site, se tiver algo urgente.
function mostrarLembrete(pendentes) {
    const deHoje = pendentes.filter(t => diasAte(t.data_entrega) === 0);
    const deAmanha = pendentes.filter(t => diasAte(t.data_entrega) === 1);
    const atrasadas = pendentes.filter(estaAtrasada);
    const urgentes = [...atrasadas, ...deHoje, ...deAmanha];
    if (urgentes.length === 0) return;

    // Se a pessoa já fechou este mesmo lembrete hoje, não mostra de novo.
    const assinatura = paraTextoData(hoje()) + ":" + urgentes.map(t => t.id).join(",");
    try {
        if (localStorage.getItem("lembreteFechado") === assinatura) return;
    } catch (erro) { /* navegador sem armazenamento: mostra sempre */ }

    const partes = [];
    if (deHoje.length) partes.push(plural(deHoje.length, "entrega hoje", "entregas hoje"));
    if (deAmanha.length) partes.push(plural(deAmanha.length, "entrega amanhã", "entregas amanhã"));
    if (atrasadas.length) partes.push(plural(atrasadas.length, "tarefa atrasada", "tarefas atrasadas"));

    const caixa = criar("section", "lembrete");
    caixa.setAttribute("role", "status");
    const conteudo = criar("div", "lembrete-conteudo");
    conteudo.append(
        criar("h2", "", "Você tem " + juntarFrase(partes) + "!"),
        criar("p", "", atrasadas.length ? "Que tal começar pelas atrasadas?" : "Não deixe para a última hora. 😉")
    );
    const lista = criar("ul");
    urgentes.slice(0, 5).forEach(tarefa => {
        const item = criar("li");
        const link = criar("a", "", tarefa.titulo + " · " + descreverPrazo(tarefa).texto.toLowerCase());
        link.href = "nova-tarefa.html?id=" + tarefa.id;
        item.appendChild(link);
        lista.appendChild(item);
    });
    if (urgentes.length > 5) lista.appendChild(criar("li", "", "+" + (urgentes.length - 5)));
    conteudo.appendChild(lista);

    const fechar = criar("button", "lembrete-fechar", "×");
    fechar.setAttribute("aria-label", "Fechar lembrete");
    fechar.addEventListener("click", async () => {
        try { localStorage.setItem("lembreteFechado", assinatura); } catch (erro) { /* tudo bem */ }
        caixa.classList.add("saindo");
        await esperar(300);
        caixa.remove();
    });

    caixa.append(criar("span", "lembrete-icone", "🔔"), conteudo, fechar);
    document.querySelector(".resumos").before(caixa);
}

async function carregarInicio() {
    try {
        const tarefas = await chamarApi("/tarefas");

        const pendentes = tarefas.filter(t => t.status === "Pendente");
        const concluidas = tarefas.filter(t => t.status === "Concluída");
        const atrasadas = pendentes.filter(estaAtrasada);
        const proximas = pendentes.filter(t => diasAte(t.data_entrega) >= 0);
        const nestaSemana = proximas.filter(t => diasAte(t.data_entrega) <= 7);

        mostrarLembrete(pendentes);

        // Os números "contam" de 0 até o valor.
        animarNumero(document.getElementById("total-tarefas"), tarefas.length);
        animarNumero(document.getElementById("total-pendentes"), pendentes.length);
        animarNumero(document.getElementById("total-atrasadas"), atrasadas.length);
        animarNumero(document.getElementById("total-concluidas"), concluidas.length);
        animarEntrada(document.querySelector(".resumos"));

        const porcentagem = tarefas.length ? Math.round(concluidas.length / tarefas.length * 100) : 0;
        document.getElementById("barra-progresso").style.width = porcentagem + "%";
        document.getElementById("texto-progresso").textContent = porcentagem + "% concluído";
        document.getElementById("texto-semana").textContent =
            nestaSemana.length + (nestaSemana.length === 1 ? " entrega" : " entregas") + " nos próximos 7 dias";

        const frase = document.getElementById("frase-dia");
        if (tarefas.length === 0) {
            frase.textContent = "Você ainda não tem tarefas. Que tal cadastrar a primeira?";
        } else if (atrasadas.length > 0) {
            frase.textContent = "Você tem " + atrasadas.length + " tarefa(s) atrasada(s). Bora colocar em dia!";
        } else if (pendentes.length === 0) {
            frase.textContent = "Tudo em dia! Nenhuma tarefa pendente.";
        } else {
            frase.textContent = "Nada atrasado. Continue assim!";
        }

        // A API já devolve as tarefas ordenadas pela data de entrega.
        preencherMiniLista(document.getElementById("lista-proximas"), proximas.slice(0, 6), "Nenhuma entrega pela frente.");
        preencherMiniLista(document.getElementById("lista-atrasadas"), atrasadas.slice(0, 6), "Nenhuma tarefa atrasada. 🎉");
    } catch (erro) {
        avisar(erro.message, "erro");
        document.getElementById("lista-proximas").replaceChildren(criar("li", "vazio", erro.message));
        document.getElementById("lista-atrasadas").replaceChildren();
    }
}

carregarInicio();
