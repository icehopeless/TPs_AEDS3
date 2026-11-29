class Visualizacao{
    static CAMPOS = {
        cabecalho: { nome: "Cabeçalho", tipo: "int de 4 bytes com o último ID usado" },
        lapide: { nome: "Lápide", tipo: "byte: ' ' marca registro válido e '*' marca registro excluído" },
        tamanho: { nome: "Tamanho do registro", tipo: "short de 2 bytes com a quantidade de bytes de dados" },
        id: { nome: "ID", tipo: "int de 4 bytes" },
        nome: { nome: "Nome", tipo: "texto: 2 bytes com o tamanho, depois os caracteres em UTF-8" },
        categoria: { nome: "Categoria", tipo: "texto: 2 bytes com o tamanho, depois os caracteres em UTF-8" },
        preco: { nome: "Preço", tipo: "float de 4 bytes" },
        estoque: { nome: "Estoque", tipo: "int de 4 bytes" },
        data: { nome: "Data de cadastro", tipo: "int de 4 bytes com os dias desde 01/01/1970" },
        sobra: { nome: "Sobra", tipo: "bytes zerados que sobraram quando uma alteração gravou um registro menor no mesmo lugar" },
        dados: { nome: "Dados", tipo: "bytes de um registro que não dá para ler" }
    };
    static FORMATO_PRECO = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

    constructor(grade, detalhes){
        this.grade = grade;
        this.detalhes = detalhes;
        this.linhas = [];
        this.celulas = [];
        this.bytes = new Int8Array(0);
        this.selecionado = null;
        this.formato = "hex";
        this.alturaDetalhes = 0;
        this.tituloDetalhes = document.createElement("h3");
        this.listaDetalhes = document.createElement("dl");
        this.montarQuadro();
        this.grade.addEventListener("mouseover", (evento) => this.apontar(evento));
        this.grade.addEventListener("mouseleave", () => this.mostrar(this.selecionado));
        this.grade.addEventListener("click", (evento) => this.clicar(evento));
        this.grade.addEventListener("keydown", (evento) => this.navegar(evento));
        this.grade.addEventListener("focusin", (evento) => this.focar(evento));
    }

    static hex(valor){
        return (valor & 0xFF).toString(16).toUpperCase().padStart(2, "0");
    }

    static formatarByte(valor, formato){
        return formato === "decimal" ? String(valor) : Visualizacao.hex(valor);
    }

    static ehPrefixo(segmento, pos){
        return (segmento.campo === "nome" || segmento.campo === "categoria") && pos < segmento.inicio + 2;
    }

    static mapear(arquivo){
        const linhas = [Visualizacao.mapearCabecalho(arquivo.bytes)];
        for (const registro of arquivo.percorrer()){
            linhas.push(Visualizacao.mapearRegistro(arquivo.bytes, registro));
        }
        return linhas;
    }

    static mapearCabecalho(bytes){
        return {
            tipo: "cabecalho",
            inicio: 0,
            fim: Arquivo.TAMANHO_CABECALHO,
            segmentos: [{ campo: "cabecalho", inicio: 0, fim: Arquivo.TAMANHO_CABECALHO, valor: ByteStream.readInt(bytes, 0) }]
        };
    }

    static lerLinha(bytes, inicio){
        let resp = Visualizacao.mapearCabecalho(bytes);
        if (inicio >= Arquivo.TAMANHO_CABECALHO){
            resp = Visualizacao.mapearRegistro(bytes, { posicao: inicio, lapide: ByteStream.readByte(bytes, inicio), tamanho: ByteStream.readShort(bytes, inicio + 1) });
        }
        return resp;
    }

    static limites(linha){
        return {
            tipo: linha.tipo,
            inicio: linha.inicio,
            fim: linha.fim,
            segmentos: linha.segmentos.map((segmento) => ({ campo: segmento.campo, inicio: segmento.inicio, fim: segmento.fim }))
        };
    }

    static mapearRegistro(bytes, registro){
        const inicioDados = registro.posicao + Arquivo.BYTES_LAPIDE_E_TAMANHO;
        const fim = inicioDados + registro.tamanho;
        const campos = Visualizacao.camposLegiveis(bytes.slice(inicioDados, fim));
        const segmentos = [
            { campo: "lapide", inicio: registro.posicao, fim: registro.posicao + 1, valor: String.fromCharCode(registro.lapide) },
            { campo: "tamanho", inicio: registro.posicao + 1, fim: inicioDados, valor: registro.tamanho }
        ];
        let fimCampos = inicioDados;
        for (const campo of campos){
            segmentos.push({ campo: campo.campo, inicio: inicioDados + campo.inicio, fim: inicioDados + campo.fim, valor: campo.valor });
            fimCampos = inicioDados + campo.fim;
        }
        if (fimCampos < fim){
            segmentos.push({ campo: campos.length === 0 ? "dados" : "sobra", inicio: fimCampos, fim: fim, valor: null });
        }
        return {
            tipo: "registro",
            inicio: registro.posicao,
            fim: fim,
            valido: registro.lapide === Arquivo.LAPIDE_VALIDA,
            id: campos.length > 0 ? campos[0].valor : null,
            nome: campos.length > 1 ? campos[1].valor : null,
            segmentos: segmentos
        };
    }

    static camposLegiveis(dados){
        let resp = [];
        try{
            resp = Produto.mapearCampos(dados);
        }catch{
            resp = [];
        }
        return resp;
    }

    static nomearCampo(linha, segmento){
        let resp = "Cabeçalho do arquivo";
        if (linha.tipo === "registro"){
            const dono = linha.id === null ? " de um registro excluído" : " do produto " + linha.id + (linha.valido ? "" : ", excluído");
            resp = Visualizacao.CAMPOS[segmento.campo].nome + dono;
        }
        return resp;
    }

    static descreverIntervalo(segmento){
        const quantidade = segmento.fim - segmento.inicio;
        return quantidade === 1 ? segmento.inicio + " (1 byte)" : segmento.inicio + " a " + (segmento.fim - 1) + " (" + quantidade + " bytes)";
    }

    static formatarValor(segmento){
        let resp = String(segmento.valor);
        if (segmento.campo === "cabecalho"){
            resp = segmento.valor + " (último ID usado)";
        }else if (segmento.campo === "lapide"){
            resp = segmento.valor === " " ? "' ' (registro válido)" : "'*' (registro excluído)";
        }else if (segmento.campo === "tamanho"){
            resp = segmento.valor + " bytes de dados";
        }else if (segmento.campo === "nome" || segmento.campo === "categoria"){
            resp = "“" + segmento.valor + "”";
        }else if (segmento.campo === "preco"){
            resp = Visualizacao.FORMATO_PRECO.format(segmento.valor);
        }else if (segmento.campo === "sobra" || segmento.campo === "dados"){
            resp = "não usado";
        }
        return resp;
    }

    static descreverValor(valor){
        let resp = Visualizacao.hex(valor) + " em hexadecimal · " + valor + " em decimal";
        if (valor < 0){
            resp += " com sinal, como o byte do Java · " + (valor & 0xFF) + " sem sinal";
        }
        return resp;
    }

    static bytesDoCaractere(valor){
        const semSinal = valor & 0xFF;
        let resp = 1;
        if (semSinal >= 0xF0){
            resp = 4;
        }else if (semSinal >= 0xE0){
            resp = 3;
        }else if (semSinal >= 0xC0){
            resp = 2;
        }
        return resp;
    }

    static caractereDoByte(bytes, segmento, pos){
        let inicio = segmento.inicio + 2;
        let resp = null;
        while (resp === null && inicio < segmento.fim){
            const fim = Math.min(inicio + Visualizacao.bytesDoCaractere(bytes[inicio]), segmento.fim);
            if (pos < fim){
                resp = { inicio: inicio, fim: fim, texto: new TextDecoder().decode(bytes.slice(inicio, fim)) };
            }
            inicio = fim;
        }
        return resp;
    }

    static descreverCaractere(bytes, caractere){
        const quantidade = caractere.fim - caractere.inicio;
        let resp = "“" + caractere.texto + "”, que ocupa 1 byte em UTF-8";
        if (quantidade > 1){
            const codigos = Array.from(bytes.slice(caractere.inicio, caractere.fim), (valor) => Visualizacao.hex(valor)).join(" ");
            const ligacao = quantidade === 2 ? " e " : " a ";
            resp = "“" + caractere.texto + "”, que ocupa " + quantidade + " bytes em UTF-8: " + codigos + ", nas posições " + caractere.inicio + ligacao + (caractere.fim - 1);
        }
        return resp;
    }

    static montarDetalhe(linha, segmento, bytes, pos){
        const itens = [
            ["Valor guardado", Visualizacao.descreverValor(bytes[pos])],
            ["Campo", Visualizacao.nomearCampo(linha, segmento)],
            ["Tipo", Visualizacao.CAMPOS[segmento.campo].tipo],
            ["Bytes do campo", Visualizacao.descreverIntervalo(segmento)],
            ["Valor do campo", Visualizacao.formatarValor(segmento)]
        ];
        if (Visualizacao.ehPrefixo(segmento, pos)){
            itens.push(["Observação", "Este byte faz parte dos 2 bytes que guardam o tamanho do texto: " + (segmento.fim - segmento.inicio - 2) + " bytes."]);
        }else if (segmento.campo === "nome" || segmento.campo === "categoria"){
            itens.push(["Caractere", Visualizacao.descreverCaractere(bytes, Visualizacao.caractereDoByte(bytes, segmento, pos))]);
        }
        return { titulo: "Byte na posição " + pos, itens: itens };
    }

    static detalharByte(linhas, bytes, pos){
        const linha = linhas.find((candidata) => pos >= candidata.inicio && pos < candidata.fim);
        let resp = null;
        if (linha !== undefined){
            const lida = Visualizacao.lerLinha(bytes, linha.inicio);
            const segmento = lida.segmentos.find((candidato) => pos >= candidato.inicio && pos < candidato.fim);
            resp = Visualizacao.montarDetalhe(lida, segmento, bytes, pos);
        }
        return resp;
    }

    static rotular(linha){
        let titulo = "Cabeçalho";
        if (linha.tipo === "registro"){
            titulo = linha.id === null ? "Registro" : "ID " + linha.id;
            if (!linha.valido){
                titulo += " · excluído";
            }
        }
        return { titulo: titulo, detalhe: "pos. " + linha.inicio + " · " + (linha.fim - linha.inicio) + " bytes" };
    }

    static descrever(linha){
        let resp = "Cabeçalho, bytes 0 a 3: o último ID usado é " + linha.segmentos[0].valor + ".";
        if (linha.tipo === "registro"){
            const situacao = linha.valido ? "Registro válido" : "Registro excluído";
            const produto = linha.id === null ? "" : " do produto " + linha.id + ", " + linha.nome + ",";
            resp = situacao + produto + " nos bytes " + linha.inicio + " a " + (linha.fim - 1) + ".";
        }
        return resp;
    }

    static classeDaLinha(linha){
        let resp = "linha-cabecalho";
        if (linha.tipo === "registro"){
            resp = linha.valido ? "linha-valida" : "linha-excluida";
        }
        return resp;
    }

    criarByte(pos, segmento){
        const celula = document.createElement("span");
        celula.className = "byte campo-" + segmento.campo;
        if (Visualizacao.ehPrefixo(segmento, pos)){
            celula.classList.add("prefixo");
        }
        celula.dataset.pos = pos;
        celula.textContent = Visualizacao.formatarByte(this.bytes[pos], this.formato);
        this.celulas[pos] = celula;
        return celula;
    }

    criarLinha(linha){
        const item = document.createElement("li");
        const rotulo = document.createElement("span");
        const titulo = document.createElement("strong");
        const detalhe = document.createElement("span");
        const descricao = document.createElement("span");
        const celulas = document.createElement("span");
        const textos = Visualizacao.rotular(linha);
        item.className = "linha-arquivo " + Visualizacao.classeDaLinha(linha);
        item.dataset.inicio = linha.inicio;
        item.tabIndex = -1;
        rotulo.className = "rotulo-linha";
        rotulo.setAttribute("aria-hidden", "true");
        titulo.textContent = textos.titulo;
        detalhe.textContent = textos.detalhe;
        rotulo.append(titulo, detalhe);
        descricao.className = "visualmente-oculto";
        descricao.textContent = Visualizacao.descrever(linha);
        celulas.className = "celulas";
        celulas.setAttribute("aria-hidden", "true");
        for (const segmento of linha.segmentos){
            for (let pos = segmento.inicio; pos < segmento.fim; pos++){
                celulas.append(this.criarByte(pos, segmento));
            }
        }
        item.append(rotulo, descricao, celulas);
        return item;
    }

    desenhar(arquivo){
        const linhas = Visualizacao.mapear(arquivo);
        this.bytes = arquivo.bytes;
        this.linhas = linhas.map(Visualizacao.limites);
        this.celulas = [];
        this.grade.replaceChildren(...linhas.map((linha) => this.criarLinha(linha)));
        if (this.selecionado !== null && this.selecionado >= this.bytes.length){
            this.selecionado = null;
        }
        this.marcarLinhaAtiva(this.selecionado === null ? 0 : this.selecionado);
        this.mostrar(this.selecionado);
    }

    indiceDaLinha(pos){
        return pos === null ? -1 : this.linhas.findIndex((linha) => pos >= linha.inicio && pos < linha.fim);
    }

    marcarLinhaAtiva(pos){
        const ativa = this.indiceDaLinha(pos);
        const itens = this.grade.children;
        for (let i = 0; i < itens.length; i++){
            itens[i].tabIndex = i === ativa ? 0 : -1;
        }
    }

    mostrar(pos){
        for (const celula of this.grade.querySelectorAll(".byte-atual, .campo-atual")){
            celula.classList.remove("byte-atual", "campo-atual");
        }
        if (pos !== null){
            const linha = this.linhas[this.indiceDaLinha(pos)];
            const segmento = linha.segmentos.find((s) => pos >= s.inicio && pos < s.fim);
            for (let i = segmento.inicio; i < segmento.fim; i++){
                this.celulas[i].classList.add("campo-atual");
            }
            this.celulas[pos].classList.add("byte-atual");
        }
        if (pos === null || this.selecionado === null){
            this.detalhes.hidden = true;
        }else{
            this.escreverDetalhe(Visualizacao.detalharByte(this.linhas, this.bytes, pos));
            this.detalhes.hidden = false;
            this.ajustarAltura();
        }
    }

    ajustarAltura(){
        const limite = Math.round(window.innerHeight * 0.45);
        this.alturaDetalhes = Math.min(limite, Math.max(this.alturaDetalhes, this.detalhes.offsetHeight));
        this.detalhes.style.minHeight = this.alturaDetalhes + "px";
    }

    fecharDetalhes(){
        const ativa = this.grade.querySelector(".linha-arquivo[tabindex='0']");
        if (ativa !== null){
            ativa.focus();
        }
        this.selecionado = null;
        this.mostrar(null);
    }

    montarQuadro(){
        const topo = document.createElement("div");
        const fechar = document.createElement("button");
        topo.className = "topo-detalhes";
        fechar.type = "button";
        fechar.className = "botao botao-pequeno";
        fechar.textContent = "Fechar";
        fechar.setAttribute("aria-label", "Fechar o detalhe do byte");
        fechar.addEventListener("click", () => this.fecharDetalhes());
        topo.append(this.tituloDetalhes, fechar);
        this.detalhes.replaceChildren(topo, this.listaDetalhes);
    }

    escreverDetalhe(detalhe){
        const itens = [];
        for (const [nome, valor] of detalhe.itens){
            const item = document.createElement("div");
            const termo = document.createElement("dt");
            const descricao = document.createElement("dd");
            termo.textContent = nome;
            descricao.textContent = valor;
            item.append(termo, descricao);
            itens.push(item);
        }
        this.tituloDetalhes.textContent = detalhe.titulo;
        this.listaDetalhes.replaceChildren(...itens);
    }

    manterVisivel(item){
        const caixa = item.getBoundingClientRect();
        const limite = this.detalhes.hidden ? window.innerHeight : this.detalhes.getBoundingClientRect().top;
        if (caixa.bottom > limite){
            window.scrollBy(0, caixa.bottom - limite + 8);
        }
    }

    selecionar(pos, focar){
        this.selecionado = pos;
        this.marcarLinhaAtiva(pos);
        this.mostrar(pos);
        if (focar){
            this.grade.children[this.indiceDaLinha(pos)].focus();
        }
        this.manterVisivel(this.grade.children[this.indiceDaLinha(pos)]);
    }

    apontar(evento){
        const celula = evento.target.closest(".byte");
        if (celula !== null && this.selecionado === null){
            this.mostrar(Number(celula.dataset.pos));
        }
    }

    clicar(evento){
        const celula = evento.target.closest(".byte");
        if (celula !== null){
            this.selecionar(Number(celula.dataset.pos), true);
        }
    }

    focar(evento){
        const item = evento.target.closest(".linha-arquivo");
        if (item !== null){
            this.marcarLinhaAtiva(Number(item.dataset.inicio));
        }
    }

    destinoDaTecla(tecla, atual){
        const linha = this.indiceDaLinha(atual);
        let destino = null;
        if (tecla === "ArrowRight" && atual + 1 < this.bytes.length){
            destino = atual + 1;
        }else if (tecla === "ArrowLeft" && atual > 0){
            destino = atual - 1;
        }else if (tecla === "ArrowDown" && linha + 1 < this.linhas.length){
            destino = this.linhas[linha + 1].inicio;
        }else if (tecla === "ArrowUp" && linha > 0){
            destino = this.linhas[linha - 1].inicio;
        }else if (tecla === "Home"){
            destino = this.linhas[linha].inicio;
        }else if (tecla === "End"){
            destino = this.linhas[linha].fim - 1;
        }
        return destino;
    }

    navegar(evento){
        const item = evento.target.closest(".linha-arquivo");
        let destino = null;
        if (this.selecionado !== null){
            destino = this.destinoDaTecla(evento.key, this.selecionado);
        }else if (item !== null && this.destinoDaTecla(evento.key, Number(item.dataset.inicio)) !== null){
            destino = Number(item.dataset.inicio);
        }
        if (destino !== null){
            evento.preventDefault();
            this.selecionar(destino, true);
        }else if (evento.key === "Escape" && this.selecionado !== null){
            evento.preventDefault();
            this.fecharDetalhes();
        }
    }

    marcarAlterados(intervalos){
        for (const celula of this.grade.querySelectorAll(".alterado")){
            celula.classList.remove("alterado");
        }
        for (const [inicio, fim] of intervalos){
            for (let pos = inicio; pos < Math.min(fim, this.celulas.length); pos++){
                this.celulas[pos].classList.add("alterado");
            }
        }
    }

    destacarIntervalo(inicio, fim){
        this.limparIntervalo();
        for (let pos = inicio; pos < Math.min(fim, this.celulas.length); pos++){
            this.celulas[pos].classList.add("no-passo");
        }
    }

    limparIntervalo(){
        for (const celula of this.grade.querySelectorAll(".no-passo")){
            celula.classList.remove("no-passo");
        }
    }

    trocarFormato(formato){
        this.formato = formato;
        this.grade.classList.toggle("grade-decimal", formato === "decimal");
        for (let pos = 0; pos < this.celulas.length; pos++){
            this.celulas[pos].textContent = Visualizacao.formatarByte(this.bytes[pos], formato);
        }
    }
}
