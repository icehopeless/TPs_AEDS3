class Produto{
    constructor(nome = "", categoria = "", preco = 0, estoque = 0, dataCadastro = Produto.dataDeHoje()){
        this.id = -1;
        this.nome = nome;
        this.categoria = categoria;
        this.preco = preco;
        this.estoque = estoque;
        this.dataCadastro = dataCadastro;
    }

    static formatarData(dia, mes, ano){
        return String(dia).padStart(2, "0") + "/" + String(mes).padStart(2, "0") + "/" + ano;
    }

    static dataDeHoje(){
        const hoje = new Date();
        return Produto.formatarData(hoje.getDate(), hoje.getMonth() + 1, hoje.getFullYear());
    }

    toByteArray(){
        const campos = [
            ByteStream.writeInt(this.id),
            ByteStream.writeString(this.nome),
            ByteStream.writeString(this.categoria),
            ByteStream.writeFloat(this.preco),
            ByteStream.writeInt(this.estoque),
            ByteStream.writeDate(this.dataCadastro)
        ];
        let tamanho = 0;
        for (const campo of campos){
            tamanho += campo.length;
        }
        const ba = new Int8Array(tamanho);
        let pos = 0;
        for (const campo of campos){
            ba.set(campo, pos);
            pos += campo.length;
        }
        return ba;
    }

    fromByteArray(ba){
        let pos = 0;
        this.id = ByteStream.readInt(ba, pos);
        pos += 4;
        this.nome = ByteStream.readString(ba, pos);
        pos += 2 + ByteStream.readShort(ba, pos);
        this.categoria = ByteStream.readString(ba, pos);
        pos += 2 + ByteStream.readShort(ba, pos);
        this.preco = ByteStream.readFloat(ba, pos);
        pos += 4;
        this.estoque = ByteStream.readInt(ba, pos);
        pos += 4;
        const data = ByteStream.readDate(ba, pos);
        this.dataCadastro = Produto.formatarData(data.getUTCDate(), data.getUTCMonth() + 1, data.getUTCFullYear());
    }

    static mapearCampos(ba){
        const campos = [];
        let pos = 0;
        campos.push({ campo: "id", inicio: pos, fim: pos + 4, valor: ByteStream.readInt(ba, pos) });
        pos += 4;
        const fimNome = pos + 2 + ByteStream.readShort(ba, pos);
        campos.push({ campo: "nome", inicio: pos, fim: fimNome, valor: ByteStream.readString(ba, pos) });
        pos = fimNome;
        const fimCategoria = pos + 2 + ByteStream.readShort(ba, pos);
        campos.push({ campo: "categoria", inicio: pos, fim: fimCategoria, valor: ByteStream.readString(ba, pos) });
        pos = fimCategoria;
        campos.push({ campo: "preco", inicio: pos, fim: pos + 4, valor: ByteStream.readFloat(ba, pos) });
        pos += 4;
        campos.push({ campo: "estoque", inicio: pos, fim: pos + 4, valor: ByteStream.readInt(ba, pos) });
        pos += 4;
        const data = ByteStream.readDate(ba, pos);
        campos.push({ campo: "data", inicio: pos, fim: pos + 4, valor: Produto.formatarData(data.getUTCDate(), data.getUTCMonth() + 1, data.getUTCFullYear()) });
        return campos;
    }
}
