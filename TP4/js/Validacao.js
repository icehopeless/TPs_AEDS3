class Validacao{
    static LIMITE_NOME = 60;
    static LIMITE_CATEGORIA = 40;
    static PRECO_MAXIMO = 99999.99;
    static ESTOQUE_MAXIMO = 999999;

    static lerPreco(texto){
        const limpo = texto.replace(/\s/g, "");
        let resp = NaN;
        if (/^-?(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$/.test(limpo)){
            resp = Number(limpo.replace(/\./g, "").replace(",", "."));
        }else if (/^-?\d+\.\d{1,2}$/.test(limpo)){
            resp = Number(limpo);
        }
        return resp === 0 ? 0 : resp;
    }

    static lerInteiro(texto){
        const limpo = texto.trim();
        return /^-?\d+$/.test(limpo) ? Number(limpo) : NaN;
    }

    static validarProduto(dados){
        let erro = null;
        if (dados.nome === ""){
            erro = { campo: "nome", texto: "Informe o nome do produto." };
        }else if (dados.nome.length > Validacao.LIMITE_NOME){
            erro = { campo: "nome", texto: "O nome pode ter no máximo " + Validacao.LIMITE_NOME + " caracteres." };
        }else if (dados.categoria === ""){
            erro = { campo: "categoria", texto: "Informe a categoria do produto." };
        }else if (dados.categoria.length > Validacao.LIMITE_CATEGORIA){
            erro = { campo: "categoria", texto: "A categoria pode ter no máximo " + Validacao.LIMITE_CATEGORIA + " caracteres." };
        }else if (Number.isNaN(dados.preco)){
            erro = { campo: "preco", texto: "Informe o preço só com números e até 2 casas decimais, por exemplo 12,50." };
        }else if (dados.preco < 0 || dados.preco > Validacao.PRECO_MAXIMO){
            erro = { campo: "preco", texto: "O preço precisa ficar entre R$ 0,00 e R$ 99.999,99." };
        }else if (!Number.isInteger(dados.estoque)){
            erro = { campo: "estoque", texto: "Informe o estoque como um número inteiro, por exemplo 30." };
        }else if (dados.estoque < 0 || dados.estoque > Validacao.ESTOQUE_MAXIMO){
            erro = { campo: "estoque", texto: "O estoque precisa ficar entre 0 e 999.999." };
        }
        return erro;
    }

    static validarId(texto){
        let erro = null;
        if (texto.trim() === ""){
            erro = "Informe o ID do produto.";
        }else if (!(Validacao.lerInteiro(texto) > 0)){
            erro = "O ID é um número inteiro maior que zero.";
        }
        return erro;
    }
}
