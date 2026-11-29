class Arquivo{
    static TAMANHO_CABECALHO = 4;
    static BYTES_LAPIDE_E_TAMANHO = 3;
    static LAPIDE_VALIDA = " ".charCodeAt(0);
    static LAPIDE_EXCLUIDA = "*".charCodeAt(0);

    constructor(nome){
        this.nome = nome;
        this.bytes = this.carregar();
        this.passos = [];
        this.alterados = [];
    }

    static plural(quantidade, singular, plural){
        return quantidade + " " + (quantidade === 1 ? singular : plural);
    }

    comecarOperacao(){
        this.passos = [];
        this.alterados = [];
    }

    registrar(texto, inicio = null, fim = null){
        this.passos.push({ texto: texto, inicio: inicio, fim: fim });
    }

    marcarAlterado(inicio, fim){
        this.alterados.push([inicio, fim]);
    }

    carregar(){
        let resp = Arquivo.converter(localStorage.getItem(this.nome));
        if (resp === null){
            resp = new Int8Array(Arquivo.TAMANHO_CABECALHO);
        }
        return resp;
    }

    salvar(){
        localStorage.setItem(this.nome, JSON.stringify(Array.from(this.bytes)));
        this.registrar("Salvou os " + this.bytes.length + " bytes do arquivo no localStorage.");
    }

    static converter(texto){
        let resp = null;
        try{
            const lista = JSON.parse(texto);
            if (Array.isArray(lista) && lista.every((valor) => Number.isInteger(valor) && valor >= -128 && valor <= 127)){
                const bytes = Int8Array.from(lista);
                if (Arquivo.estruturaValida(bytes)){
                    resp = bytes;
                }
            }
        }catch{
            resp = null;
        }
        return resp;
    }

    static estruturaValida(bytes){
        let valida = bytes.length >= Arquivo.TAMANHO_CABECALHO;
        let pos = Arquivo.TAMANHO_CABECALHO;
        let maiorId = 0;
        while (valida && pos < bytes.length){
            if (pos + Arquivo.BYTES_LAPIDE_E_TAMANHO > bytes.length){
                valida = false;
            }else{
                const lapide = ByteStream.readByte(bytes, pos);
                const tamanho = ByteStream.readShort(bytes, pos + 1);
                const fim = pos + Arquivo.BYTES_LAPIDE_E_TAMANHO + tamanho;
                if ((lapide !== Arquivo.LAPIDE_VALIDA && lapide !== Arquivo.LAPIDE_EXCLUIDA) || tamanho <= 0 || fim > bytes.length){
                    valida = false;
                }else if (lapide === Arquivo.LAPIDE_VALIDA && Arquivo.registroLegivel(bytes.slice(pos + Arquivo.BYTES_LAPIDE_E_TAMANHO, fim))){
                    maiorId = Math.max(maiorId, ByteStream.readInt(bytes, pos + Arquivo.BYTES_LAPIDE_E_TAMANHO));
                }else if (lapide === Arquivo.LAPIDE_VALIDA){
                    valida = false;
                }
                pos = fim;
            }
        }
        return valida && ByteStream.readInt(bytes, 0) >= maiorId;
    }

    static registroLegivel(dados){
        let resp = true;
        try{
            new Produto().fromByteArray(dados);
        }catch{
            resp = false;
        }
        return resp;
    }

    static normalizar(texto){
        return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    }

    lerRegistro(pos){
        const registro = {
            posicao: pos,
            lapide: ByteStream.readByte(this.bytes, pos),
            tamanho: ByteStream.readShort(this.bytes, pos + 1),
            produto: null
        };
        const inicioDados = pos + Arquivo.BYTES_LAPIDE_E_TAMANHO;
        if (registro.lapide === Arquivo.LAPIDE_VALIDA){
            registro.produto = new Produto();
            registro.produto.fromByteArray(this.bytes.slice(inicioDados, inicioDados + registro.tamanho));
        }
        return registro;
    }

    acrescentar(dados){
        const pos = this.bytes.length;
        const maior = new Int8Array(pos + Arquivo.BYTES_LAPIDE_E_TAMANHO + dados.length);
        maior.set(this.bytes, 0);
        maior.set(ByteStream.writeByte(Arquivo.LAPIDE_VALIDA), pos);
        maior.set(ByteStream.writeShort(dados.length), pos + 1);
        maior.set(dados, pos + Arquivo.BYTES_LAPIDE_E_TAMANHO);
        this.bytes = maior;
        this.marcarAlterado(pos, this.bytes.length);
        return pos;
    }

    create(produto){
        this.comecarOperacao();
        const ultimoId = ByteStream.readInt(this.bytes, 0);
        this.registrar("Leu o cabeçalho (bytes 0 a 3): o último ID usado era " + ultimoId + ".", 0, Arquivo.TAMANHO_CABECALHO);
        produto.id = ultimoId + 1;
        this.bytes.set(ByteStream.writeInt(produto.id), 0);
        this.marcarAlterado(0, Arquivo.TAMANHO_CABECALHO);
        this.registrar("Gravou o novo último ID, " + produto.id + ", no cabeçalho.", 0, Arquivo.TAMANHO_CABECALHO);
        const dados = produto.toByteArray();
        this.registrar("Converteu o produto em " + dados.length + " bytes com o ByteStream (toByteArray).");
        const pos = this.acrescentar(dados);
        this.registrar("Acrescentou o registro no fim do arquivo, na posição " + pos + ": lápide ' ', tamanho " + dados.length + " e os " + dados.length + " bytes do produto.", pos, this.bytes.length);
        this.salvar();
        return produto.id;
    }

    localizar(id){
        let resp = null;
        let pos = Arquivo.TAMANHO_CABECALHO;
        let olhados = 0;
        while (resp === null && pos < this.bytes.length){
            const registro = this.lerRegistro(pos);
            olhados++;
            if (registro.produto !== null && registro.produto.id === id){
                resp = registro;
            }
            pos += Arquivo.BYTES_LAPIDE_E_TAMANHO + registro.tamanho;
        }
        if (resp !== null){
            this.registrar("Percorreu o arquivo a partir da posição " + Arquivo.TAMANHO_CABECALHO + " e achou o ID " + id + " na posição " + resp.posicao + ", depois de olhar " + Arquivo.plural(olhados, "registro", "registros") + ".", resp.posicao, resp.posicao + Arquivo.BYTES_LAPIDE_E_TAMANHO + resp.tamanho);
        }else if (olhados === 0){
            this.registrar("O arquivo não tem nenhum registro, então não achou o ID " + id + ".");
        }else{
            this.registrar("Percorreu o arquivo, olhou " + (olhados === 1 ? "o único registro" : "os " + olhados + " registros") + " e não achou o ID " + id + ".");
        }
        return resp;
    }

    read(id){
        this.comecarOperacao();
        const registro = this.localizar(id);
        let resp = null;
        if (registro !== null){
            const inicioDados = registro.posicao + Arquivo.BYTES_LAPIDE_E_TAMANHO;
            this.registrar("Converteu os " + registro.tamanho + " bytes do registro de volta num produto (fromByteArray).", inicioDados, inicioDados + registro.tamanho);
            resp = registro.produto;
        }
        return resp;
    }

    update(produto){
        this.comecarOperacao();
        const registro = this.localizar(produto.id);
        let resp = false;
        if (registro !== null){
            const dados = produto.toByteArray();
            const inicioDados = registro.posicao + Arquivo.BYTES_LAPIDE_E_TAMANHO;
            const fimDados = inicioDados + registro.tamanho;
            this.registrar("O registro novo tem " + dados.length + " bytes, e o espaço do antigo tem " + registro.tamanho + ".");
            if (dados.length <= registro.tamanho){
                const sobra = registro.tamanho - dados.length;
                this.bytes.fill(0, inicioDados, fimDados);
                this.bytes.set(dados, inicioDados);
                this.marcarAlterado(inicioDados, fimDados);
                let texto = "Coube: regravou os dados no mesmo lugar, nos bytes " + inicioDados + " a " + (fimDados - 1);
                if (sobra === 1){
                    texto += ", e zerou 1 byte que sobrou";
                }else if (sobra > 1){
                    texto += ", e zerou os " + sobra + " bytes que sobraram";
                }
                this.registrar(texto + ".", inicioDados, fimDados);
            }else{
                this.bytes.set(ByteStream.writeByte(Arquivo.LAPIDE_EXCLUIDA), registro.posicao);
                this.marcarAlterado(registro.posicao, registro.posicao + 1);
                this.registrar("Não coube: trocou a lápide do registro antigo, na posição " + registro.posicao + ", para '*'.", registro.posicao, registro.posicao + 1);
                const pos = this.acrescentar(dados);
                this.registrar("Acrescentou o registro novo no fim do arquivo, na posição " + pos + ".", pos, this.bytes.length);
            }
            this.salvar();
            resp = true;
        }
        return resp;
    }

    delete(id){
        this.comecarOperacao();
        const registro = this.localizar(id);
        let resp = false;
        if (registro !== null){
            this.bytes.set(ByteStream.writeByte(Arquivo.LAPIDE_EXCLUIDA), registro.posicao);
            this.marcarAlterado(registro.posicao, registro.posicao + 1);
            this.registrar("Trocou a lápide da posição " + registro.posicao + " de ' ' para '*'. Os outros " + (registro.tamanho + 2) + " bytes do registro continuam no arquivo.", registro.posicao, registro.posicao + 1);
            this.salvar();
            resp = true;
        }
        return resp;
    }

    readAll(){
        const resp = [];
        let pos = Arquivo.TAMANHO_CABECALHO;
        while (pos < this.bytes.length){
            const registro = this.lerRegistro(pos);
            if (registro.produto !== null){
                resp.push(registro.produto);
            }
            pos += Arquivo.BYTES_LAPIDE_E_TAMANHO + registro.tamanho;
        }
        return resp;
    }

    buscarPorNome(trecho){
        this.comecarOperacao();
        const procurado = Arquivo.normalizar(trecho);
        const validos = this.readAll();
        const resp = validos.filter((produto) => procurado !== "" && Arquivo.normalizar(produto.nome).includes(procurado));
        this.registrar("Percorreu o arquivo inteiro, leu " + Arquivo.plural(validos.length, "registro válido", "registros válidos") + " e comparou cada nome com “" + trecho + "”, sem diferenciar maiúsculas nem acentos.");
        if (resp.length === 0){
            this.registrar("Nenhum nome combinou.");
        }else{
            this.registrar(resp.length === 1 ? "1 produto combinou." : resp.length + " produtos combinaram.");
        }
        return resp;
    }

    percorrer(){
        const resp = [];
        let pos = Arquivo.TAMANHO_CABECALHO;
        while (pos < this.bytes.length){
            const registro = this.lerRegistro(pos);
            resp.push(registro);
            pos += Arquivo.BYTES_LAPIDE_E_TAMANHO + registro.tamanho;
        }
        return resp;
    }
}
