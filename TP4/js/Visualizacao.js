class Visualizacao{
    constructor(grade){
        this.grade = grade;
    }

    static hex(valor){
        return (valor & 0xFF).toString(16).toUpperCase().padStart(2, "0");
    }

    static mapear(arquivo){
        const linhas = [{
            tipo: "cabecalho",
            inicio: 0,
            fim: Arquivo.TAMANHO_CABECALHO,
            segmentos: [{ campo: "cabecalho", inicio: 0, fim: Arquivo.TAMANHO_CABECALHO, valor: ByteStream.readInt(arquivo.bytes, 0) }]
        }];
        for (const registro of arquivo.percorrer()){
            linhas.push(Visualizacao.mapearRegistro(arquivo.bytes, registro));
        }
        return linhas;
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

    static criarByte(valor, pos, segmento){
        const celula = document.createElement("span");
        celula.className = "byte campo-" + segmento.campo;
        if ((segmento.campo === "nome" || segmento.campo === "categoria") && pos < segmento.inicio + 2){
            celula.classList.add("prefixo");
        }
        celula.dataset.pos = pos;
        celula.textContent = Visualizacao.hex(valor);
        return celula;
    }

    criarLinha(linha, bytes){
        const item = document.createElement("li");
        const rotulo = document.createElement("span");
        const titulo = document.createElement("strong");
        const detalhe = document.createElement("span");
        const descricao = document.createElement("span");
        const celulas = document.createElement("span");
        const textos = Visualizacao.rotular(linha);
        item.className = "linha-arquivo " + Visualizacao.classeDaLinha(linha);
        item.dataset.inicio = linha.inicio;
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
                celulas.append(Visualizacao.criarByte(bytes[pos], pos, segmento));
            }
        }
        item.append(rotulo, descricao, celulas);
        return item;
    }

    desenhar(arquivo){
        const linhas = Visualizacao.mapear(arquivo);
        this.grade.replaceChildren(...linhas.map((linha) => this.criarLinha(linha, arquivo.bytes)));
    }
}
