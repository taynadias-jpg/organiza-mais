// Página Matérias: cadastra, edita e exclui matérias e mostra o progresso de cada uma.

const listaMaterias = document.getElementById("lista-materias");
const formMateria = document.getElementById("form-materia");
const campoNome = document.getElementById("nome-materia");
const campoCor = document.getElementById("cor-materia");
const botaoMateria = document.getElementById("botao-materia");
const botaoCancelar = document.getElementById("cancelar-edicao");

// Quando não é null, o formulário está editando esta matéria.
let materiaEditando = null;

function criarCardMateria(materia) {
    const card = criar("article", "materia-card");
    card.style.setProperty("--cor", materia.cor);

    const porcentagem = materia.total_tarefas
        ? Math.round(materia.tarefas_concluidas / materia.total_tarefas * 100)
        : 0;

    card.appendChild(criar("h3", "", materia.nome));
    card.appendChild(criar("p", "",
        materia.total_tarefas + " tarefa(s) · " +
        materia.tarefas_pendentes + " pendente(s) · " +
        materia.tarefas_concluidas + " concluída(s)"));

    const barra = criar("div", "progresso");
    const preenchido = criar("div");
    // A barra começa vazia e "enche" até a porcentagem.
    preenchido.style.width = "0%";
    requestAnimationFrame(() => requestAnimationFrame(() => preenchido.style.width = porcentagem + "%"));
    barra.appendChild(preenchido);
    card.append(barra, criar("div", "progresso-texto", porcentagem + "% concluído"));

    const acoes = criar("div", "acoes");
    const verTarefas = criar("a", "botao secundario pequeno", "Ver tarefas");
    // A página de tarefas já abre filtrada por esta matéria.
    verTarefas.href = "tarefas.html?materia=" + materia.id;

    const editar = criar("button", "secundario pequeno", "Editar");
    editar.addEventListener("click", () => comecarEdicao(materia));

    const excluir = criar("button", "perigo pequeno", "Excluir");
    excluir.addEventListener("click", async () => {
        if (materia.total_tarefas > 0) {
            await confirmar({
                tipo: "bloqueio",
                titulo: "Não dá para excluir",
                mensagem: 'A matéria "' + materia.nome + '" ainda tem ' + materia.total_tarefas +
                    (materia.total_tarefas === 1 ? " tarefa" : " tarefas") +
                    ". Exclua as tarefas ou troque a matéria delas antes."
            });
            return;
        }
        const certeza = await confirmar({
            titulo: "Excluir matéria?",
            mensagem: 'A matéria "' + materia.nome + '" será apagada. Depois você terá alguns segundos para desfazer.'
        });
        if (!certeza) return;
        excluir.disabled = true;
        try {
            await chamarApi("/materias/" + materia.id, "DELETE");
            card.classList.add("saindo");
            await esperar(350);
            carregarMaterias();
            avisar("Matéria excluída.", "sucesso", {
                texto: "Desfazer",
                aoClicar: async () => {
                    try {
                        await chamarApi("/materias/restaurar", "POST", materia);
                        avisar("Matéria restaurada!", "info");
                        carregarMaterias();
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

    acoes.append(verTarefas, editar, excluir);
    card.appendChild(acoes);
    return card;
}

function comecarEdicao(materia) {
    materiaEditando = materia;
    campoNome.value = materia.nome;
    campoCor.value = materia.cor;
    document.getElementById("etiqueta-materia").textContent = "Editando matéria";
    document.getElementById("titulo-form-materia").textContent = "Editar " + materia.nome;
    botaoMateria.textContent = "Salvar alterações";
    botaoCancelar.hidden = false;
    campoNome.focus();
    window.scrollTo({ top: 0, behavior: "smooth" });
}

function limparFormulario() {
    materiaEditando = null;
    formMateria.reset();
    document.getElementById("etiqueta-materia").textContent = "Nova matéria";
    document.getElementById("titulo-form-materia").textContent = "Adicionar matéria";
    botaoMateria.textContent = "＋ Adicionar matéria";
    botaoCancelar.hidden = true;
}

let primeiraCarga = true;

async function carregarMaterias() {
    if (primeiraCarga) mostrarCarregando(listaMaterias, 3);
    try {
        const materias = await chamarApi("/materias");
        listaMaterias.replaceChildren();
        if (materias.length === 0) {
            listaMaterias.appendChild(mensagemVazia("Nenhuma matéria ainda. Elas também são criadas sozinhas quando você cadastra uma tarefa.", "📚"));
        } else {
            materias.forEach(m => listaMaterias.appendChild(criarCardMateria(m)));
            if (primeiraCarga) animarEntrada(listaMaterias);
        }
    } catch (erro) {
        listaMaterias.replaceChildren(mensagemVazia(erro.message, "🔌"));
    }
    primeiraCarga = false;
}

formMateria.addEventListener("submit", async evento => {
    evento.preventDefault();
    const dados = { nome: campoNome.value.trim(), cor: campoCor.value };
    if (!dados.nome) {
        marcarCampoComErro(campoNome);
        avisar("Digite o nome da matéria.", "erro");
        return;
    }

    if (materiaEditando) {
        const mudancas = [];
        if (dados.nome !== materiaEditando.nome) {
            mudancas.push({ campo: "Nome", antes: materiaEditando.nome, depois: dados.nome });
        }
        if (dados.cor.toLowerCase() !== materiaEditando.cor.toLowerCase()) {
            mudancas.push({ campo: "Cor", antes: materiaEditando.cor, depois: dados.cor });
        }
        if (mudancas.length === 0) {
            avisar("Você não mudou nada nesta matéria.", "info");
            return;
        }
        const quantidade = materiaEditando.total_tarefas;
        let texto = "";
        if (quantidade === 1) texto = "A tarefa desta matéria também vai mostrar a mudança.";
        if (quantidade > 1) texto = "As " + quantidade + " tarefas desta matéria também vão mostrar a mudança.";
        const salvar = await confirmar({ tipo: "edicao", titulo: "Salvar alterações?", mensagem: texto, mudancas });
        if (!salvar) return;
    }

    botaoMateria.disabled = true;
    try {
        if (materiaEditando) {
            await chamarApi("/materias/" + materiaEditando.id, "PUT", dados);
            avisar("Matéria atualizada!");
        } else {
            await chamarApi("/materias", "POST", dados);
            avisar("Matéria adicionada!");
        }
        limparFormulario();
        carregarMaterias();
    } catch (erro) {
        avisar(erro.message, "erro");
    } finally {
        botaoMateria.disabled = false;
    }
});

botaoCancelar.addEventListener("click", limparFormulario);
carregarMaterias();
