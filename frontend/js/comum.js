// Funções usadas por todas as páginas do Agendaê.

// Endereço da API (o Flask entrega o site e a API no mesmo endereço).
const API_URL = "/api";

// ---------- Comunicação com a API (Fetch) ----------

async function chamarApi(caminho, metodo = "GET", dados = null) {
    const opcoes = { method: metodo, headers: {} };
    if (dados) {
        opcoes.headers["Content-Type"] = "application/json";
        opcoes.body = JSON.stringify(dados);
    }

    let resposta;
    try {
        resposta = await fetch(API_URL + caminho, opcoes);
    } catch (erro) {
        throw new Error("Não foi possível conectar. Confira se o Flask está ligado.");
    }

    const resultado = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
        throw new Error(resultado.erro || "Algo deu errado. Tente de novo.");
    }
    return resultado;
}

// ---------- Datas ----------

// Transforma "2026-11-26" em uma data local (sem problema de fuso horário).
function lerData(textoData) {
    const [ano, mes, dia] = textoData.split("-").map(Number);
    return new Date(ano, mes - 1, dia);
}

function paraTextoData(data) {
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");
    return data.getFullYear() + "-" + mes + "-" + dia;
}

function hoje() {
    const agora = new Date();
    return new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
}

function formatarData(textoData) {
    return textoData.split("-").reverse().join("/");
}

// Quantos dias faltam até a entrega (negativo = já passou).
function diasAte(textoData) {
    const umDia = 24 * 60 * 60 * 1000;
    return Math.round((lerData(textoData) - hoje()) / umDia);
}

function estaAtrasada(tarefa) {
    return tarefa.status === "Pendente" && diasAte(tarefa.data_entrega) < 0;
}

// Texto amigável do prazo, como "amanhã" ou "atrasada há 2 dias".
function descreverPrazo(tarefa) {
    if (tarefa.status === "Concluída") return { texto: "Concluída", classe: "feita" };
    const dias = diasAte(tarefa.data_entrega);
    if (dias < -1) return { texto: "Atrasada há " + -dias + " dias", classe: "atrasada" };
    if (dias === -1) return { texto: "Atrasada desde ontem", classe: "atrasada" };
    if (dias === 0) return { texto: "Entrega hoje", classe: "hoje" };
    if (dias === 1) return { texto: "Entrega amanhã", classe: "hoje" };
    return { texto: "Faltam " + dias + " dias", classe: "" };
}

// ---------- Elementos da página ----------

// Cria um elemento HTML. Usamos textContent para o texto digitado
// pela pessoa nunca ser interpretado como código.
function criar(tag, classe = "", texto = "") {
    const elemento = document.createElement(tag);
    if (classe) elemento.className = classe;
    if (texto) elemento.textContent = texto;
    return elemento;
}

function mensagemVazia(texto, icone = "📭") {
    const caixa = criar("div", "vazio");
    caixa.append(criar("span", "vazio-icone", icone), criar("p", "", texto));
    return caixa;
}

// Mostra "cartões fantasma" piscando enquanto os dados carregam.
function mostrarCarregando(container, quantidade = 3) {
    container.replaceChildren();
    for (let i = 0; i < quantidade; i++) container.appendChild(criar("div", "esqueleto"));
}

// Faz os itens de uma lista aparecerem um depois do outro.
function animarEntrada(container) {
    [...container.children].forEach((filho, posicao) => {
        filho.style.setProperty("--i", Math.min(posicao, 10));
        filho.classList.add("entrando");
        // Tira a classe no fim, senão a animação "trava" o efeito de passar o mouse.
        filho.addEventListener("animationend", () => filho.classList.remove("entrando"), { once: true });
    });
}

// Faz um número "contar" de 0 até o valor final.
function animarNumero(elemento, valorFinal) {
    const duracao = 700;
    const inicio = performance.now();
    function passo(agora) {
        const progresso = Math.min((agora - inicio) / duracao, 1);
        const suave = 1 - Math.pow(1 - progresso, 3);
        elemento.textContent = Math.round(valorFinal * suave);
        if (progresso < 1) requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
}

// Espera uma animação de CSS terminar (com limite de tempo, por segurança).
function esperar(milissegundos) {
    return new Promise(resolver => setTimeout(resolver, milissegundos));
}

// Faz um campo do formulário tremer e ficar vermelho até a pessoa digitar.
function marcarCampoComErro(campo) {
    campo.classList.remove("campo-erro");
    void campo.offsetWidth; // reinicia a animação se já estava marcado
    campo.classList.add("campo-erro");
    campo.addEventListener("input", () => campo.classList.remove("campo-erro"), { once: true });
}

// ---------- Avisos (notificações) ----------

const ICONES_AVISO = { sucesso: "✓", erro: "!", info: "i" };

// Mostra um aviso no canto da tela.
// tipo: "sucesso", "erro" ou "info". (true também vale como "erro".)
// acao (opcional): um botão dentro do aviso, ex.: { texto: "Desfazer", aoClicar: funcao }
function avisar(texto, tipo = "sucesso", acao = null) {
    if (tipo === true) tipo = "erro";
    // Aviso com botão fica mais tempo na tela, para dar tempo de clicar.
    const duracao = acao ? 6000 : tipo === "erro" ? 5000 : 3500;

    let pilha = document.getElementById("avisos");
    if (!pilha) {
        pilha = criar("div");
        pilha.id = "avisos";
        pilha.setAttribute("aria-live", "polite");
        document.body.appendChild(pilha);
    }

    const aviso = criar("div", "aviso " + tipo);
    aviso.setAttribute("role", tipo === "erro" ? "alert" : "status");
    const fechar = criar("button", "aviso-fechar", "×");
    fechar.setAttribute("aria-label", "Fechar aviso");
    const barraTempo = criar("span", "aviso-tempo");
    barraTempo.style.animationDuration = duracao + "ms";
    aviso.append(criar("span", "aviso-icone", ICONES_AVISO[tipo]), criar("span", "aviso-texto", texto));

    const remover = async () => {
        if (aviso.classList.contains("saindo")) return;
        aviso.classList.add("saindo");
        await esperar(250);
        aviso.remove();
    };

    if (acao) {
        const botaoAcao = criar("button", "aviso-acao", acao.texto);
        botaoAcao.addEventListener("click", async () => {
            botaoAcao.disabled = true;
            remover();
            await acao.aoClicar();
        });
        aviso.appendChild(botaoAcao);
    }
    aviso.append(fechar, barraTempo);
    pilha.appendChild(aviso);

    // No máximo 3 avisos ao mesmo tempo.
    while (pilha.children.length > 3) pilha.firstChild.remove();

    fechar.addEventListener("click", remover);
    setTimeout(remover, duracao);
}

// ---------- Janela de confirmação ----------

// Substitui o confirm() do navegador (que nem sempre aparece) por uma janela própria.
// Uso:
//   await confirmar({ titulo: "Excluir tarefa?", mensagem: "Não dá para desfazer." })
//   await confirmar({ tipo: "edicao", titulo: "Salvar alterações?",
//                     mudancas: [{ campo: "Prioridade", antes: "Média", depois: "Alta" }] })
//   await confirmar({ tipo: "bloqueio", titulo: "Não dá para excluir", mensagem: "..." })
//     (só avisa, com um botão "Entendi")
// Devolve true se a pessoa confirmou e false se cancelou.
function confirmar({ titulo, mensagem = "", tipo = "exclusao", textoBotao, mudancas = [] }) {
    const ehExclusao = tipo === "exclusao";
    const ehBloqueio = tipo === "bloqueio";
    return new Promise(resolver => {
        const fundo = criar("div", "modal-fundo");
        const caixa = criar("div", "modal modal-" + tipo);
        caixa.setAttribute("role", "alertdialog");
        caixa.setAttribute("aria-modal", "true");
        caixa.setAttribute("aria-labelledby", "modal-titulo");

        const tituloModal = criar("h2", "", titulo);
        tituloModal.id = "modal-titulo";
        const icone = ehExclusao ? "🗑️" : ehBloqueio ? "🔒" : "✏️";
        caixa.append(criar("div", "modal-icone", icone), tituloModal);
        if (mensagem) caixa.appendChild(criar("p", "", mensagem));

        // Lista do que vai mudar: "Prioridade: Média → Alta"
        if (mudancas.length > 0) {
            const lista = criar("ul", "modal-mudancas");
            mudancas.forEach(m => {
                const item = criar("li");
                item.append(
                    criar("strong", "", m.campo),
                    criar("span", "antes", m.antes || "(vazio)"),
                    criar("span", "seta", "→"),
                    criar("span", "depois", m.depois || "(vazio)")
                );
                lista.appendChild(item);
            });
            caixa.appendChild(lista);
        }

        const botoes = criar("div", "modal-botoes");
        const cancelar = criar("button", "secundario", "Cancelar");
        const confirmarBotao = criar("button", ehExclusao ? "perigo-forte" : "",
            textoBotao || (ehExclusao ? "Sim, excluir" : ehBloqueio ? "Entendi" : "Sim, salvar"));
        if (ehBloqueio) {
            botoes.append(confirmarBotao);
        } else {
            botoes.append(cancelar, confirmarBotao);
        }
        caixa.appendChild(botoes);
        fundo.appendChild(caixa);
        document.body.appendChild(fundo);
        (ehBloqueio ? confirmarBotao : cancelar).focus();

        let fechando = false;
        const fecharModal = async resposta => {
            if (fechando) return; // evita clique duplo
            fechando = true;
            document.removeEventListener("keydown", teclado);
            fundo.classList.add("saindo");
            await esperar(200);
            fundo.remove();
            resolver(resposta);
        };
        const teclado = evento => { if (evento.key === "Escape") fecharModal(false); };

        cancelar.addEventListener("click", () => fecharModal(false));
        confirmarBotao.addEventListener("click", () => fecharModal(!ehBloqueio));
        fundo.addEventListener("click", evento => { if (evento.target === fundo) fecharModal(false); });
        document.addEventListener("keydown", teclado);
    });
}

// ---------- Confete ao concluir ----------

function soltarConfete(elemento) {
    const cores = ["#7656c8", "#27ae60", "#f2c94c", "#e2803a", "#2f80ed"];
    const posicao = elemento.getBoundingClientRect();
    for (let i = 0; i < 14; i++) {
        const pedaco = criar("span", "confete");
        const angulo = (Math.PI * 2 * i) / 14;
        const distancia = 30 + Math.random() * 30;
        pedaco.style.left = (posicao.left + posicao.width / 2) + "px";
        pedaco.style.top = (posicao.top + posicao.height / 2) + "px";
        pedaco.style.background = cores[i % cores.length];
        pedaco.style.setProperty("--x", Math.cos(angulo) * distancia + "px");
        pedaco.style.setProperty("--y", Math.sin(angulo) * distancia + "px");
        document.body.appendChild(pedaco);
        setTimeout(() => pedaco.remove(), 700);
    }
}

// ---------- Checklist (subtarefas) dentro do cartão ----------

// Guarda quais checklists estão abertos, para não fecharem quando a lista recarrega.
const checklistsAbertos = new Set();

function criarChecklist(tarefa) {
    const caixa = criar("div", "checklist");
    const topo = criar("button", "checklist-topo");
    topo.type = "button";
    const contador = criar("span", "checklist-contador");
    const barra = criar("div", "progresso mini");
    const preenchido = criar("div");
    barra.appendChild(preenchido);
    const seta = criar("span", "checklist-seta", "▾");
    topo.append(contador, barra, seta);

    const lista = criar("ul", "checklist-itens");
    const formAdicionar = criar("form", "checklist-novo");
    const campoNovo = criar("input");
    campoNovo.placeholder = "Novo item do checklist...";
    campoNovo.maxLength = 120;
    campoNovo.setAttribute("aria-label", "Novo item do checklist");
    const botaoNovo = criar("button", "secundario pequeno", "＋");
    botaoNovo.setAttribute("aria-label", "Adicionar item");
    formAdicionar.append(campoNovo, botaoNovo);

    // Atualiza o "2/3" e a barrinha sem recarregar a página.
    function atualizarProgresso() {
        const total = tarefa.subtarefas.length;
        const feitas = tarefa.subtarefas.filter(s => s.feita).length;
        contador.textContent = total ? "☑ " + feitas + "/" + total + " do checklist" : "＋ Adicionar checklist";
        barra.hidden = total === 0;
        preenchido.style.width = (total ? feitas / total * 100 : 0) + "%";
        caixa.classList.toggle("completo", total > 0 && feitas === total);
        caixa.classList.toggle("vazio-checklist", total === 0);
    }

    function criarItem(subtarefa) {
        const item = criar("li");
        if (subtarefa.feita) item.classList.add("feito");
        const marcar = criar("button", "check mini" + (subtarefa.feita ? " marcado" : ""), subtarefa.feita ? "✓" : "");
        marcar.type = "button";
        marcar.setAttribute("aria-label", (subtarefa.feita ? "Desmarcar " : "Marcar ") + subtarefa.texto);
        marcar.addEventListener("click", async () => {
            marcar.disabled = true;
            try {
                const atualizada = await chamarApi("/subtarefas/" + subtarefa.id, "PATCH");
                subtarefa.feita = atualizada.feita;
                marcar.classList.toggle("marcado", subtarefa.feita);
                marcar.textContent = subtarefa.feita ? "✓" : "";
                item.classList.toggle("feito", subtarefa.feita);
                if (subtarefa.feita) {
                    marcar.classList.remove("pulando");
                    void marcar.offsetWidth;
                    marcar.classList.add("pulando");
                }
                atualizarProgresso();
                const todas = tarefa.subtarefas.every(s => s.feita);
                if (subtarefa.feita && todas && tarefa.status === "Pendente") {
                    soltarConfete(marcar);
                    avisar("Checklist completo! Não esqueça de concluir a tarefa.", "info");
                }
            } catch (erro) {
                avisar(erro.message, "erro");
            }
            marcar.disabled = false;
        });

        const remover = criar("button", "checklist-remover", "×");
        remover.type = "button";
        remover.setAttribute("aria-label", "Remover " + subtarefa.texto);
        remover.addEventListener("click", async () => {
            const certeza = await confirmar({
                titulo: "Remover item?",
                mensagem: 'O item "' + subtarefa.texto + '" será removido do checklist.',
                textoBotao: "Sim, remover"
            });
            if (!certeza) return;
            try {
                await chamarApi("/subtarefas/" + subtarefa.id, "DELETE");
                tarefa.subtarefas = tarefa.subtarefas.filter(s => s.id !== subtarefa.id);
                item.classList.add("saindo");
                await esperar(250);
                item.remove();
                atualizarProgresso();
            } catch (erro) {
                avisar(erro.message, "erro");
            }
        });

        item.append(marcar, criar("span", "", subtarefa.texto), remover);
        return item;
    }

    formAdicionar.addEventListener("submit", async evento => {
        evento.preventDefault();
        const texto = campoNovo.value.trim();
        if (!texto) {
            marcarCampoComErro(campoNovo);
            return;
        }
        botaoNovo.disabled = true;
        try {
            const nova = await chamarApi("/tarefas/" + tarefa.id + "/subtarefas", "POST", { texto });
            tarefa.subtarefas.push(nova);
            const item = criarItem(nova);
            item.classList.add("entrando");
            lista.appendChild(item);
            campoNovo.value = "";
            atualizarProgresso();
        } catch (erro) {
            avisar(erro.message, "erro");
        }
        botaoNovo.disabled = false;
        campoNovo.focus();
    });

    tarefa.subtarefas.forEach(s => lista.appendChild(criarItem(s)));
    const corpo = criar("div", "checklist-corpo");
    const interno = criar("div");
    interno.append(lista, formAdicionar);
    corpo.appendChild(interno);
    caixa.append(topo, corpo);

    if (checklistsAbertos.has(tarefa.id)) caixa.classList.add("aberto");
    topo.setAttribute("aria-expanded", caixa.classList.contains("aberto"));
    // Fechado, o conteúdo não recebe clique nem foco pelo teclado.
    interno.inert = !caixa.classList.contains("aberto");
    topo.addEventListener("click", () => {
        const aberto = caixa.classList.toggle("aberto");
        topo.setAttribute("aria-expanded", aberto);
        interno.inert = !aberto;
        if (aberto) {
            checklistsAbertos.add(tarefa.id);
            if (tarefa.subtarefas.length === 0) campoNovo.focus();
        } else {
            checklistsAbertos.delete(tarefa.id);
        }
    });

    atualizarProgresso();
    return caixa;
}

// ---------- Cartão de tarefa ----------

// Monta o cartão de uma tarefa, com botões de concluir, editar e excluir.
function criarCardTarefa(tarefa, aoMudar) {
    const card = criar("article", "tarefa-card");
    card.style.setProperty("--cor", tarefa.cor);
    if (tarefa.status === "Concluída") card.classList.add("concluida");

    const check = criar("button", "check", tarefa.status === "Concluída" ? "✓" : "");
    if (tarefa.status === "Concluída") check.classList.add("marcado");
    check.title = tarefa.status === "Concluída" ? "Marcar como pendente" : "Marcar como concluída";
    check.setAttribute("aria-label", check.title);
    check.addEventListener("click", async () => {
        check.disabled = true;
        try {
            const atualizada = await chamarApi("/tarefas/" + tarefa.id + "/status", "PATCH");
            if (atualizada.status === "Concluída") {
                check.classList.add("marcado", "pulando");
                check.textContent = "✓";
                card.classList.add("concluida");
                soltarConfete(check);
                avisar("Boa! Tarefa concluída. 🎉");
            } else {
                check.classList.remove("marcado");
                check.textContent = "";
                card.classList.remove("concluida");
                avisar("Tarefa voltou para pendente.", "info");
            }
            // Deixa a animação aparecer antes de reorganizar a lista.
            await esperar(600);
            aoMudar();
        } catch (erro) {
            avisar(erro.message, "erro");
            check.disabled = false;
        }
    });

    const info = criar("div", "info");
    info.appendChild(criar("h3", "", tarefa.titulo));

    const selos = criar("div", "selos");
    const seloMateria = criar("span", "selo materia", tarefa.materia);
    seloMateria.style.setProperty("--cor", tarefa.cor);
    const prazo = descreverPrazo(tarefa);
    selos.append(
        seloMateria,
        criar("span", "selo", "📅 " + formatarData(tarefa.data_entrega)),
        criar("span", "selo " + prazo.classe, prazo.texto)
    );
    if (tarefa.prioridade !== "Média") {
        selos.appendChild(criar("span", "selo " + tarefa.prioridade.toLowerCase(), "Prioridade " + tarefa.prioridade.toLowerCase()));
    }
    info.appendChild(selos);

    if (tarefa.descricao) info.appendChild(criar("p", "", tarefa.descricao));
    info.appendChild(criarChecklist(tarefa));

    const acoes = criar("div", "acoes");
    const editar = criar("a", "botao secundario pequeno", "Editar");
    editar.href = "nova-tarefa.html?id=" + tarefa.id;
    const excluir = criar("button", "perigo pequeno", "Excluir");
    excluir.addEventListener("click", async () => {
        const itens = tarefa.subtarefas.length;
        const certeza = await confirmar({
            titulo: "Excluir tarefa?",
            mensagem: '"' + tarefa.titulo + '" (' + tarefa.materia + ") será apagada" +
                (itens ? ", junto com os " + itens + " itens do checklist" : "") +
                ". Depois você terá alguns segundos para desfazer."
        });
        if (!certeza) return;
        excluir.disabled = true;
        try {
            await chamarApi("/tarefas/" + tarefa.id, "DELETE");
            card.classList.add("saindo");
            await esperar(350);
            aoMudar();
            avisar("Tarefa excluída.", "sucesso", {
                texto: "Desfazer",
                aoClicar: async () => {
                    try {
                        // Manda a tarefa inteira de volta, com o mesmo id e checklist.
                        await chamarApi("/tarefas/restaurar", "POST", tarefa);
                        avisar("Tarefa restaurada!", "info");
                        aoMudar();
                    } catch (erro) {
                        avisar(erro.message, "erro");
                    }
                }
            });
        } catch (erro) {
            avisar(erro.message, "erro");
            excluir.disabled = false;
        }
    });
    acoes.append(editar, excluir);

    card.append(check, info, acoes);
    return card;
}

// ---------- Tema claro / escuro ----------

function temaAtual() {
    return document.documentElement.dataset.tema === "escuro" ? "escuro" : "claro";
}

function criarBotaoTema() {
    const topo = document.querySelector(".topo");
    if (!topo) return;
    const botao = criar("button", "botao-tema");
    botao.type = "button";
    const icone = criar("span");
    botao.appendChild(icone);

    function atualizarIcone() {
        const escuro = temaAtual() === "escuro";
        icone.textContent = escuro ? "☀️" : "🌙";
        botao.title = escuro ? "Mudar para o tema claro" : "Mudar para o tema escuro";
        botao.setAttribute("aria-label", botao.title);
    }

    botao.addEventListener("click", async () => {
        const novo = temaAtual() === "escuro" ? "claro" : "escuro";
        // As cores mudam devagar durante a troca.
        document.documentElement.classList.add("trocando-tema");
        document.documentElement.dataset.tema = novo;
        try { localStorage.setItem("tema", novo); } catch (erro) { /* navegador sem armazenamento */ }
        botao.classList.toggle("girou");
        atualizarIcone();
        await esperar(400);
        document.documentElement.classList.remove("trocando-tema");
    });

    atualizarIcone();
    topo.appendChild(botao);
}

// ---------- Menu ----------

document.addEventListener("DOMContentLoaded", () => {
    criarBotaoTema();

    const pagina = location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".menu a").forEach(link => {
        if (link.getAttribute("href") === pagina) link.classList.add("ativo");
    });

    const botaoMenu = document.querySelector(".menu-botao");
    const menu = document.querySelector(".menu");
    if (botaoMenu && menu) {
        botaoMenu.addEventListener("click", () => {
            const aberto = menu.classList.toggle("aberto");
            botaoMenu.setAttribute("aria-expanded", aberto);
            botaoMenu.textContent = aberto ? "✕ Fechar" : "☰ Menu";
        });
    }
});
