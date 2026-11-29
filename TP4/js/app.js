const arquivo = new Arquivo("aeds3-tp4-produtos.db");
const visualizacao = new Visualizacao(document.getElementById("grade"), document.getElementById("detalhes-byte"));
const formatoPreco = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const ABAS = ["incluir", "buscar", "alterar", "excluir"];
const CAMPOS = ["nome", "categoria", "preco", "estoque"];
const CATEGORIAS_SUGERIDAS = ["Papelaria", "Mercearia", "Padaria", "Limpeza", "Eletrônicos"];
const ICONES = { sucesso: "✔ ", erro: "✖ ", aviso: "ℹ " };
const ATRASO_PASSO = 550;
const EXEMPLOS = [
    ["Caderno 10 matérias", "Papelaria", 24.9, 30],
    ["Pão de Queijo 1 kg", "Padaria", 32.5, 12],
    ["Caneta Esferográfica Azul", "Papelaria", 2.75, 150],
    ["Detergente Neutro 500 ml", "Limpeza", 2.79, 48],
    ["Fone de Ouvido Bluetooth", "Eletrônicos", 129.9, 7]
];
const animacao = { temporizador: null, pendentes: [] };

function elemento(id){
    return document.getElementById(id);
}

function arredondarPreco(valor){
    return Math.round(valor * 100) / 100;
}

function escreverPreco(valor){
    return arredondarPreco(valor).toFixed(2).replace(".", ",");
}

function mostrarMensagem(texto, tipo){
    const mensagem = elemento("mensagem");
    const icone = document.createElement("span");
    icone.setAttribute("aria-hidden", "true");
    icone.textContent = ICONES[tipo];
    mensagem.className = "mensagem mensagem-" + tipo;
    mensagem.replaceChildren(icone, texto);
    mensagem.hidden = false;
}

function esconderMensagem(){
    elemento("mensagem").hidden = true;
}

function lerCampos(prefixo){
    return {
        nome: elemento(prefixo + "-nome").value.trim(),
        categoria: elemento(prefixo + "-categoria").value.trim(),
        preco: Validacao.lerPreco(elemento(prefixo + "-preco").value),
        estoque: Validacao.lerInteiro(elemento(prefixo + "-estoque").value)
    };
}

function limparErroDoCampo(entrada){
    const aviso = elemento(entrada.id + "-erro");
    entrada.removeAttribute("aria-invalid");
    entrada.removeAttribute("aria-describedby");
    if (aviso !== null){
        aviso.remove();
    }
}

function marcarCampo(entrada, texto){
    const aviso = document.createElement("p");
    aviso.id = entrada.id + "-erro";
    aviso.className = "erro-campo";
    aviso.textContent = texto;
    entrada.after(aviso);
    entrada.setAttribute("aria-invalid", "true");
    entrada.setAttribute("aria-describedby", aviso.id);
    esconderMensagem();
    entrada.focus();
}

function marcarErro(prefixo, erro){
    for (const campo of CAMPOS){
        limparErroDoCampo(elemento(prefixo + "-" + campo));
    }
    if (erro !== null){
        marcarCampo(elemento(prefixo + "-" + erro.campo), erro.texto);
    }
}

function localizarPeloId(campo, carregar){
    const entrada = elemento(campo);
    const erro = Validacao.validarId(entrada.value);
    limparErroDoCampo(entrada);
    if (erro === null){
        carregar(Validacao.lerInteiro(entrada.value));
    }else{
        marcarCampo(entrada, erro);
    }
}

function criarItem(titulo, valor){
    const item = document.createElement("div");
    const termo = document.createElement("dt");
    const descricao = document.createElement("dd");
    termo.textContent = titulo;
    descricao.textContent = valor;
    item.append(termo, descricao);
    return item;
}

function criarAcoes(produto){
    const acoes = document.createElement("div");
    acoes.className = "acoes";
    for (const acao of ["alterar", "excluir"]){
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "botao botao-pequeno";
        botao.dataset.acao = acao;
        botao.dataset.id = produto.id;
        botao.textContent = acao === "alterar" ? "Alterar" : "Excluir";
        botao.setAttribute("aria-label", botao.textContent + " " + produto.nome + ", ID " + produto.id);
        acoes.append(botao);
    }
    return acoes;
}

function criarCartao(produto, comAcoes){
    const cartao = document.createElement("article");
    const titulo = document.createElement("h3");
    const lista = document.createElement("dl");
    cartao.className = "cartao-produto";
    titulo.textContent = produto.nome;
    lista.append(
        criarItem("ID", String(produto.id)),
        criarItem("Categoria", produto.categoria),
        criarItem("Preço", formatoPreco.format(produto.preco)),
        criarItem("Estoque", String(produto.estoque)),
        criarItem("Cadastro", produto.dataCadastro)
    );
    cartao.append(titulo, lista);
    if (comAcoes){
        cartao.append(criarAcoes(produto));
    }
    return cartao;
}

function criarCelula(texto, classe){
    const celula = document.createElement("td");
    celula.textContent = texto;
    if (classe){
        celula.className = classe;
    }
    return celula;
}

function textoDaTabelaVazia(){
    const excluidos = arquivo.bytes.length - Arquivo.TAMANHO_CABECALHO;
    let resp = "Nenhum produto no arquivo ainda. Use a aba Incluir para cadastrar o primeiro.";
    if (excluidos > 0){
        resp = "Nenhum produto válido no arquivo. Os " + excluidos + " bytes depois do cabeçalho são de registros excluídos, marcados com a lápide '*'.";
    }
    return resp;
}

function atualizarTabela(produtos){
    const corpo = elemento("corpo-tabela");
    corpo.replaceChildren();
    elemento("cartoes-produtos").replaceChildren(...produtos.map((produto) => criarCartao(produto, true)));
    for (const produto of produtos){
        const linha = document.createElement("tr");
        const nome = document.createElement("th");
        const acoes = document.createElement("td");
        nome.scope = "row";
        nome.textContent = produto.nome;
        acoes.append(criarAcoes(produto));
        linha.append(
            criarCelula(String(produto.id), "numero"),
            nome,
            criarCelula(produto.categoria),
            criarCelula(formatoPreco.format(produto.preco), "numero"),
            criarCelula(String(produto.estoque), "numero"),
            criarCelula(produto.dataCadastro),
            acoes
        );
        corpo.append(linha);
    }
    elemento("tabela-produtos").hidden = produtos.length === 0;
    elemento("tabela-vazia").textContent = textoDaTabelaVazia();
    elemento("tabela-vazia").hidden = produtos.length > 0;
}

function atualizarCategorias(produtos){
    const categorias = new Set(CATEGORIAS_SUGERIDAS);
    const lista = elemento("categorias");
    for (const produto of produtos){
        categorias.add(produto.categoria);
    }
    lista.replaceChildren();
    for (const categoria of categorias){
        const opcao = document.createElement("option");
        opcao.value = categoria;
        lista.append(opcao);
    }
}

function atualizarArquivo(){
    visualizacao.desenhar(arquivo);
    elemento("resumo-arquivo").textContent = arquivo.bytes.length + " bytes · último ID usado: " + ByteStream.readInt(arquivo.bytes, 0);
}

function criarItemPasso(passo){
    const item = document.createElement("li");
    item.textContent = passo.texto;
    if (passo.inicio !== null){
        item.className = "passo-com-bytes";
        item.tabIndex = 0;
        item.dataset.inicio = passo.inicio;
        item.dataset.fim = passo.fim;
    }
    return item;
}

function revelarProximoPasso(){
    const lista = elemento("lista-passos");
    for (const item of lista.querySelectorAll(".passo-atual")){
        item.classList.remove("passo-atual");
    }
    if (animacao.pendentes.length > 0){
        const item = animacao.pendentes.shift();
        item.classList.add("passo-atual");
        lista.append(item);
        if (item.dataset.inicio !== undefined){
            visualizacao.destacarIntervalo(Number(item.dataset.inicio), Number(item.dataset.fim));
        }else{
            visualizacao.limparIntervalo();
        }
        animacao.temporizador = setTimeout(revelarProximoPasso, ATRASO_PASSO);
    }else{
        animacao.temporizador = null;
        visualizacao.limparIntervalo();
        visualizacao.marcarAlterados(arquivo.alterados);
        if (document.activeElement === elemento("pular-animacao")){
            elemento("animar-passos").focus();
        }
        elemento("pular-animacao").hidden = true;
    }
}

function pularAnimacao(){
    if (animacao.temporizador !== null){
        clearTimeout(animacao.temporizador);
        elemento("lista-passos").append(...animacao.pendentes);
        animacao.pendentes = [];
        revelarProximoPasso();
    }
}

function mostrarPassos(operacao){
    const lista = elemento("lista-passos");
    const titulo = elemento("operacao-passos");
    const itens = arquivo.passos.map(criarItemPasso);
    pularAnimacao();
    titulo.textContent = "Última operação: " + operacao;
    titulo.hidden = false;
    if (elemento("animar-passos").checked && itens.length > 1){
        lista.replaceChildren();
        visualizacao.marcarAlterados([]);
        animacao.pendentes = itens;
        elemento("pular-animacao").hidden = false;
        revelarProximoPasso();
    }else{
        lista.replaceChildren(...itens);
        visualizacao.marcarAlterados(arquivo.alterados);
    }
}

function carregarExemplos(){
    const existentes = arquivo.readAll().length;
    if (existentes === 0 || window.confirm("O arquivo já tem " + Arquivo.plural(existentes, "produto", "produtos") + ". Incluir mesmo assim os " + EXEMPLOS.length + " produtos de exemplo, com IDs novos, no fim do arquivo?")){
        const passos = [];
        const alterados = [[0, Arquivo.TAMANHO_CABECALHO]];
        for (const [nome, categoria, preco, estoque] of EXEMPLOS){
            const pos = arquivo.bytes.length;
            const id = arquivo.create(new Produto(nome, categoria, preco, estoque));
            passos.push({ texto: "Incluiu “" + nome + "” com o ID " + id + " no fim do arquivo, na posição " + pos + ".", inicio: pos, fim: arquivo.bytes.length });
            alterados.push([pos, arquivo.bytes.length]);
        }
        passos.push({ texto: "Cada inclusão leu e regravou o último ID no cabeçalho e salvou o arquivo no localStorage.", inicio: 0, fim: Arquivo.TAMANHO_CABECALHO });
        arquivo.passos = passos;
        arquivo.alterados = alterados;
        atualizarTela();
        mostrarPassos("carregar os produtos de exemplo");
        mostrarMensagem(EXEMPLOS.length + " produtos de exemplo incluídos no arquivo.", "sucesso");
    }
}

function apagarArquivo(){
    if (window.confirm("Apagar o arquivo inteiro? Todos os produtos e bytes serão perdidos.")){
        arquivo.apagar();
        elemento("form-alterar").hidden = true;
        elemento("confirmar-exclusao").hidden = true;
        atualizarTela();
        mostrarPassos("apagar o arquivo");
        mostrarMensagem("Arquivo apagado. Agora ele tem só o cabeçalho.", "sucesso");
    }
}

function compactar(){
    const antes = arquivo.bytes.length;
    arquivo.reorganizar();
    atualizarTela();
    mostrarPassos("compactar o arquivo");
    if (arquivo.bytes.length === antes){
        mostrarMensagem("Não havia nada para compactar: o arquivo continua com " + antes + " bytes, sem registros excluídos nem sobras.", "aviso");
    }else{
        mostrarMensagem("Arquivo compactado: passou de " + antes + " para " + arquivo.bytes.length + " bytes.", "sucesso");
    }
}

function baixar(){
    const endereco = URL.createObjectURL(new Blob([arquivo.bytes], { type: "application/octet-stream" }));
    const link = document.createElement("a");
    link.href = endereco;
    link.download = "produtos.db";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(function(){
        URL.revokeObjectURL(endereco);
    }, 1000);
}

function destacarPasso(evento){
    const item = evento.target.closest("li[data-inicio]");
    if (item !== null){
        visualizacao.destacarIntervalo(Number(item.dataset.inicio), Number(item.dataset.fim));
    }
}

function atualizarTela(){
    const produtos = arquivo.readAll();
    atualizarTabela(produtos);
    atualizarCategorias(produtos);
    atualizarArquivo();
    elemento("resultado-busca").replaceChildren();
}

function ativarAba(nome, focar){
    for (const aba of ABAS){
        const botao = elemento("aba-" + aba);
        const ativa = aba === nome;
        botao.setAttribute("aria-selected", String(ativa));
        botao.tabIndex = ativa ? 0 : -1;
        elemento("painel-" + aba).hidden = !ativa;
    }
    esconderMensagem();
    if (focar){
        elemento("aba-" + nome).focus();
    }
}

function navegarAbas(evento){
    const atual = ABAS.indexOf(evento.currentTarget.id.replace("aba-", ""));
    let proxima = -1;
    if (evento.key === "ArrowRight"){
        proxima = (atual + 1) % ABAS.length;
    }else if (evento.key === "ArrowLeft"){
        proxima = (atual + ABAS.length - 1) % ABAS.length;
    }else if (evento.key === "Home"){
        proxima = 0;
    }else if (evento.key === "End"){
        proxima = ABAS.length - 1;
    }
    if (proxima >= 0){
        evento.preventDefault();
        ativarAba(ABAS[proxima], true);
    }
}

function incluir(evento){
    evento.preventDefault();
    const dados = lerCampos("incluir");
    const erro = Validacao.validarProduto(dados);
    marcarErro("incluir", erro);
    if (erro === null){
        const id = arquivo.create(new Produto(dados.nome, dados.categoria, arredondarPreco(dados.preco), dados.estoque));
        evento.currentTarget.reset();
        atualizarTela();
        mostrarPassos("incluir o produto “" + dados.nome + "”");
        mostrarMensagem("Produto “" + dados.nome + "” incluído com o ID " + id + ".", "sucesso");
        elemento("incluir-nome").focus();
    }
}

function buscar(evento){
    evento.preventDefault();
    const termo = elemento("buscar-termo").value.trim();
    const resultado = elemento("resultado-busca");
    resultado.replaceChildren();
    if (termo === ""){
        mostrarMensagem("Digite um ID ou parte do nome para buscar.", "erro");
        elemento("buscar-termo").focus();
    }else{
        let encontrados = [];
        if (/^\d+$/.test(termo)){
            const produto = arquivo.read(Number(termo));
            encontrados = produto === null ? [] : [produto];
        }else{
            encontrados = arquivo.buscarPorNome(termo);
        }
        for (const produto of encontrados){
            resultado.append(criarCartao(produto, true));
        }
        mostrarPassos("buscar “" + termo + "”");
        if (encontrados.length === 0){
            mostrarMensagem("Nenhum produto encontrado para “" + termo + "”.", "aviso");
        }else{
            mostrarMensagem(encontrados.length === 1 ? "1 produto encontrado." : encontrados.length + " produtos encontrados.", "sucesso");
        }
    }
}

function carregarParaAlterar(id){
    const produto = arquivo.read(id);
    const formulario = elemento("form-alterar");
    marcarErro("alterar", null);
    limparErroDoCampo(elemento("alterar-id"));
    mostrarPassos("ler o produto " + id + " para alterar");
    if (produto === null){
        formulario.hidden = true;
        mostrarMensagem("Não há produto com o ID " + id + " no arquivo.", "erro");
        elemento("alterar-id").focus();
    }else{
        elemento("alterar-id").value = produto.id;
        elemento("alterar-nome").value = produto.nome;
        elemento("alterar-categoria").value = produto.categoria;
        elemento("alterar-preco").value = escreverPreco(produto.preco);
        elemento("alterar-estoque").value = produto.estoque;
        formulario.dataset.id = produto.id;
        formulario.hidden = false;
        esconderMensagem();
        elemento("alterar-nome").focus();
    }
}

function fecharAlteracao(){
    elemento("form-alterar").hidden = true;
    elemento("alterar-id").value = "";
    elemento("alterar-id").focus();
}

function alterar(evento){
    evento.preventDefault();
    const dados = lerCampos("alterar");
    const erro = Validacao.validarProduto(dados);
    marcarErro("alterar", erro);
    if (erro === null){
        const produto = arquivo.read(Number(evento.currentTarget.dataset.id));
        if (produto === null){
            fecharAlteracao();
            mostrarMensagem("Esse produto não está mais no arquivo.", "erro");
        }else{
            produto.nome = dados.nome;
            produto.categoria = dados.categoria;
            produto.preco = arredondarPreco(dados.preco);
            produto.estoque = dados.estoque;
            const tamanhoAntes = arquivo.bytes.length;
            arquivo.update(produto);
            fecharAlteracao();
            atualizarTela();
            mostrarPassos("alterar o produto " + produto.id);
            if (arquivo.bytes.length > tamanhoAntes){
                mostrarMensagem("Produto " + produto.id + " alterado. O registro novo não coube no lugar do antigo e foi gravado no fim do arquivo.", "sucesso");
            }else{
                mostrarMensagem("Produto " + produto.id + " alterado no mesmo lugar do arquivo.", "sucesso");
            }
        }
    }
}

function carregarParaExcluir(id){
    const produto = arquivo.read(id);
    const confirmacao = elemento("confirmar-exclusao");
    limparErroDoCampo(elemento("excluir-id"));
    mostrarPassos("ler o produto " + id + " para excluir");
    if (produto === null){
        confirmacao.hidden = true;
        mostrarMensagem("Não há produto com o ID " + id + " no arquivo.", "erro");
        elemento("excluir-id").focus();
    }else{
        elemento("excluir-id").value = produto.id;
        elemento("resumo-exclusao").replaceChildren(criarCartao(produto, false));
        confirmacao.dataset.id = produto.id;
        confirmacao.hidden = false;
        esconderMensagem();
        elemento("botao-excluir").focus();
    }
}

function fecharExclusao(){
    elemento("confirmar-exclusao").hidden = true;
    elemento("excluir-id").value = "";
    elemento("excluir-id").focus();
}

function excluir(){
    const id = Number(elemento("confirmar-exclusao").dataset.id);
    const excluiu = arquivo.delete(id);
    fecharExclusao();
    atualizarTela();
    mostrarPassos("excluir o produto " + id);
    if (excluiu){
        mostrarMensagem("Produto " + id + " excluído. Só a lápide do registro mudou.", "sucesso");
    }else{
        mostrarMensagem("Esse produto não está mais no arquivo.", "erro");
    }
}

function acaoDeProduto(evento){
    const botao = evento.target.closest("button[data-acao]");
    if (botao !== null){
        const id = Number(botao.dataset.id);
        if (botao.dataset.acao === "alterar"){
            ativarAba("alterar", false);
            carregarParaAlterar(id);
        }else{
            ativarAba("excluir", false);
            carregarParaExcluir(id);
        }
    }
}

function iniciar(){
    window.addEventListener("storage", function(evento){
        if (evento.key === arquivo.nome || evento.key === null){
            arquivo.bytes = arquivo.carregar();
            atualizarTela();
            mostrarMensagem("O arquivo mudou em outra aba, e esta tela foi atualizada com os bytes novos.", "aviso");
        }
    });
    for (const aba of ABAS){
        const botao = elemento("aba-" + aba);
        botao.addEventListener("click", function(){
            ativarAba(aba, false);
        });
        botao.addEventListener("keydown", navegarAbas);
    }
    elemento("form-incluir").addEventListener("submit", incluir);
    elemento("form-buscar").addEventListener("submit", buscar);
    elemento("form-localizar-alterar").addEventListener("submit", function(evento){
        evento.preventDefault();
        localizarPeloId("alterar-id", carregarParaAlterar);
    });
    elemento("alterar-id").addEventListener("input", function(){
        elemento("form-alterar").hidden = true;
    });
    elemento("form-alterar").addEventListener("submit", alterar);
    elemento("cancelar-alteracao").addEventListener("click", fecharAlteracao);
    elemento("form-localizar-excluir").addEventListener("submit", function(evento){
        evento.preventDefault();
        localizarPeloId("excluir-id", carregarParaExcluir);
    });
    elemento("excluir-id").addEventListener("input", function(){
        elemento("confirmar-exclusao").hidden = true;
    });
    elemento("botao-excluir").addEventListener("click", excluir);
    elemento("cancelar-exclusao").addEventListener("click", fecharExclusao);
    elemento("corpo-tabela").addEventListener("click", acaoDeProduto);
    elemento("resultado-busca").addEventListener("click", acaoDeProduto);
    elemento("cartoes-produtos").addEventListener("click", acaoDeProduto);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches){
        elemento("animar-passos").checked = false;
    }
    elemento("pular-animacao").addEventListener("click", pularAnimacao);
    elemento("carregar-exemplos").addEventListener("click", carregarExemplos);
    elemento("apagar-arquivo").addEventListener("click", apagarArquivo);
    for (const formulario of [elemento("form-incluir"), elemento("form-alterar"), elemento("form-localizar-alterar"), elemento("form-localizar-excluir")]){
        formulario.addEventListener("input", function(evento){
            limparErroDoCampo(evento.target);
        });
    }
    elemento("compactar").addEventListener("click", compactar);
    elemento("baixar").addEventListener("click", baixar);
    elemento("lista-passos").addEventListener("mouseover", destacarPasso);
    elemento("lista-passos").addEventListener("focusin", destacarPasso);
    elemento("lista-passos").addEventListener("mouseleave", function(){
        visualizacao.limparIntervalo();
    });
    elemento("lista-passos").addEventListener("focusout", function(){
        visualizacao.limparIntervalo();
    });
    for (const opcao of document.querySelectorAll("input[name='formato']")){
        opcao.addEventListener("change", function(){
            visualizacao.trocarFormato(opcao.value);
        });
    }
    atualizarTela();
}

iniciar();
