class Arquivo{
    static TAMANHO_CABECALHO = 4;
    static BYTES_LAPIDE_E_TAMANHO = 3;
    static LAPIDE_VALIDA = " ".charCodeAt(0);
    static LAPIDE_EXCLUIDA = "*".charCodeAt(0);

    constructor(nome){
        this.nome = nome;
        this.bytes = this.carregar();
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
    }

    create(produto){
        produto.id = ByteStream.readInt(this.bytes, 0) + 1;
        this.bytes.set(ByteStream.writeInt(produto.id), 0);
        this.acrescentar(produto.toByteArray());
        this.salvar();
        return produto.id;
    }

    localizar(id){
        let resp = null;
        let pos = Arquivo.TAMANHO_CABECALHO;
        while (resp === null && pos < this.bytes.length){
            const registro = this.lerRegistro(pos);
            if (registro.produto !== null && registro.produto.id === id){
                resp = registro;
            }
            pos += Arquivo.BYTES_LAPIDE_E_TAMANHO + registro.tamanho;
        }
        return resp;
    }

    read(id){
        const registro = this.localizar(id);
        return registro === null ? null : registro.produto;
    }

    update(produto){
        const registro = this.localizar(produto.id);
        let resp = false;
        if (registro !== null){
            const dados = produto.toByteArray();
            const inicioDados = registro.posicao + Arquivo.BYTES_LAPIDE_E_TAMANHO;
            if (dados.length <= registro.tamanho){
                this.bytes.fill(0, inicioDados, inicioDados + registro.tamanho);
                this.bytes.set(dados, inicioDados);
            }else{
                this.bytes.set(ByteStream.writeByte(Arquivo.LAPIDE_EXCLUIDA), registro.posicao);
                this.acrescentar(dados);
            }
            this.salvar();
            resp = true;
        }
        return resp;
    }

    delete(id){
        const registro = this.localizar(id);
        let resp = false;
        if (registro !== null){
            this.bytes.set(ByteStream.writeByte(Arquivo.LAPIDE_EXCLUIDA), registro.posicao);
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
        const procurado = Arquivo.normalizar(trecho);
        return this.readAll().filter((produto) => procurado !== "" && Arquivo.normalizar(produto.nome).includes(procurado));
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
