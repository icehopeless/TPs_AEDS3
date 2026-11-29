# Relatório — Trabalho Prático 4 de AEDS III

## Participantes

| Nome | GitHub |
|---|---|
| Gabriel Agostinho | [icehopeless](https://github.com/icehopeless) |
| Isaque de Sousa | [Ws49](https://github.com/Ws49) |
| Kaio Ferreira Dias | [KaioT2](https://github.com/KaioT2) |
| Natan França | [Nt-0411](https://github.com/Nt-0411) |


## Descrição geral do sistema

O sistema desenvolvido neste trabalho é uma página web interativa chamada **Produtos em Bytes**. Seu objetivo é demonstrar as operações CRUD — inclusão, leitura, alteração e exclusão — aplicadas a produtos armazenados em um único vetor de bytes, simulando a organização de um arquivo binário.

Cada produto possui os seguintes dados:

- **ID**, gerado automaticamente pelo sistema;
- **nome**;
- **categoria**;
- **preço**;
- **estoque**;
- **data de cadastro**, preenchida automaticamente.

A aplicação permite executar as operações pela interface gráfica e, ao mesmo tempo, acompanhar como cada operação modifica o arquivo de bytes. O conteúdo do arquivo é persistido no `localStorage` do navegador, utilizando a chave `aeds3-tp4-produtos.db`. Dessa forma, os dados continuam disponíveis quando a página é recarregada no mesmo navegador.

A página está disponível na branch `TP4`, na pasta TP4 do repositório do grupo: [TPs_AEDS3](https://github.com/icehopeless/TPs_AEDS3/tree/TP4).

## Tecnologias utilizadas

O trabalho foi desenvolvido com:

- **HTML**, para estruturar a página, os formulários, a tabela de produtos e os controles da visualização;
- **CSS**, para definir o layout, as cores dos campos, a responsividade e os estados visuais da aplicação;
- **JavaScript**, para implementar as classes, a serialização dos dados, as operações CRUD, a validação dos campos, a persistência e a visualização dos bytes.

Não é necessário utilizar servidor ou banco de dados externo para executar a página. Basta abrir o arquivo `TP4/index.html` em um navegador com JavaScript habilitado.

## Organização da interface

A página é dividida em duas colunas principais.

Na primeira coluna ficam o painel de operações e o painel de passo a passo. O painel de operações possui quatro abas:

1. **Incluir**;
2. **Buscar**;
3. **Alterar**;
4. **Excluir**.

Também estão disponíveis os botões **Carregar exemplos** e **Apagar arquivo**.

Na segunda coluna ficam o painel **Arquivo em bytes** e o painel **Produtos no arquivo**. O primeiro apresenta o vetor completo de bytes, enquanto o segundo mostra os produtos válidos lidos a partir desse vetor.

### Captura da página inicial


<img src="relatorio_tp4_assets/01-tela-inicial.png" alt="Tela inicial da aplicação Produtos em Bytes">

## Estrutura dos registros no arquivo

Os dados são armazenados em um `Int8Array`. O arquivo começa com um cabeçalho de 4 bytes, que guarda o último ID utilizado. Depois do cabeçalho, os registros são gravados sequencialmente.

Cada registro possui a seguinte estrutura:

1. **Lápide**: 1 byte. O caractere espaço indica um registro válido e o caractere `*` indica um registro excluído;
2. **Tamanho do registro**: 2 bytes, armazenados como um `short`;
3. **Dados do produto**, contendo:
   - ID: 4 bytes, como `int`;
   - nome: 2 bytes com o tamanho do texto, seguidos pelos bytes UTF-8;
   - categoria: 2 bytes com o tamanho do texto, seguidos pelos bytes UTF-8;
   - preço: 4 bytes, como `float`;
   - estoque: 4 bytes, como `int`;
   - data de cadastro: 4 bytes, representando a quantidade de dias desde 01/01/1970.

Os números são armazenados em ordem **big-endian**, seguindo o padrão utilizado pela biblioteca `DataOutputStream`/`DataInputStream` do Java. A classe `ByteStream` é responsável por converter os valores entre os tipos JavaScript e os vetores de bytes.

A própria interface apresenta uma legenda de cores para distinguir o cabeçalho, a lápide, o tamanho, o ID, o nome, a categoria, o preço, o estoque, a data e as sobras de espaço.

### Captura da organização do arquivo


<img src="relatorio_tp4_assets/02-produtos-exemplo.png" alt="Visualização colorida do arquivo em bytes">

## Operações CRUD

### Inclusão de produtos — Create

A aba **Incluir** recebe o nome, a categoria, o preço e a quantidade em estoque. A data de cadastro é gerada automaticamente e o ID é definido pelo sistema.

Durante a inclusão, o sistema:

1. lê o último ID usado no cabeçalho;
2. incrementa esse ID;
3. grava o novo último ID no cabeçalho;
4. transforma o objeto `Produto` em bytes;
5. acrescenta um novo registro ao final do arquivo;
6. salva o vetor atualizado no `localStorage`;
7. atualiza a tabela de produtos, a grade de bytes e o passo a passo da operação.

O usuário também pode clicar em **Carregar exemplos** para inserir cinco produtos de demonstração. Se já houver produtos cadastrados, a aplicação solicita confirmação antes de acrescentar os exemplos.

### Captura da inclusão


<img src="relatorio_tp4_assets/02-produtos-exemplo.png" alt="Inclusão de um produto">

### Leitura e busca de produtos — Read

A aba **Buscar** permite pesquisar por:

- ID exato do produto;
- parte do nome do produto.

A busca percorre o arquivo desde o início, registro por registro. Registros excluídos são ignorados. A comparação por nome não diferencia letras maiúsculas de minúsculas nem acentos. Os resultados são apresentados em cartões com o ID, nome, categoria, preço, estoque e data de cadastro.

A tabela **Produtos no arquivo** também realiza uma leitura completa do vetor de bytes e mostra todos os produtos válidos armazenados.

### Captura da busca


<img src="relatorio_tp4_assets/03-busca-produto.png" alt="Busca de produtos pelo ID ou pelo nome">

### Alteração de produtos — Update

Na aba **Alterar**, o usuário informa o ID do produto. O sistema percorre o arquivo e carrega os dados encontrados para o formulário de edição.

Depois da alteração, existem dois comportamentos possíveis:

- se os novos dados ocuparem o mesmo espaço ou menos espaço que o registro anterior, o produto é regravado na posição original e os bytes restantes são zerados;
- se os novos dados não couberem no espaço antigo, o registro antigo recebe a lápide `*` e o novo registro é gravado no final do arquivo.

A aplicação informa qual dos dois comportamentos ocorreu. Essa diferença pode ser observada na grade de bytes e no passo a passo da operação.

### Captura da alteração


<img src="relatorio_tp4_assets/04-alteracao-e-passo-a-passo.png" alt="Alteração de um produto">

### Exclusão de produtos — Delete

Na aba **Excluir**, o usuário informa o ID do produto. O sistema carrega um resumo do produto e solicita uma confirmação antes da exclusão.

A exclusão é lógica. Em vez de remover fisicamente os bytes do arquivo, o sistema troca apenas a lápide do registro válido para `*`. Os demais bytes continuam armazenados, mas deixam de ser considerados pela leitura dos produtos. Essa técnica evita deslocar todos os registros seguintes.

### Captura da exclusão lógica


<img src="relatorio_tp4_assets/06-exclusao-logica.png" alt="Exclusão lógica de um produto">

## Operações especiais

Além do CRUD básico, foram implementadas as seguintes operações especiais.

### Visualização detalhada dos bytes

A classe `Visualizacao` desenha o conteúdo do `Int8Array` em uma grade. Cada byte recebe uma cor de acordo com o campo ao qual pertence. Ao passar o mouse ou selecionar um byte, a interface informa:

- a posição do byte;
- o valor em hexadecimal e em decimal;
- o campo correspondente;
- o tipo do campo;
- o intervalo de bytes ocupado pelo campo;
- o valor interpretado do campo.

Nos campos de texto, a visualização também informa como os caracteres ocupam espaço em UTF-8. A grade pode ser navegada pelo teclado usando as setas, `Home`, `End` e `Esc`.

### Passo a passo das operações

A aplicação registra as etapas internas de cada operação. Os passos são mostrados no painel **Passo a passo** e podem ser exibidos um por vez, com uma animação de 550 milissegundos entre as etapas.

Quando o usuário passa o mouse sobre um passo ou chega até ele usando `Tab`, os bytes envolvidos naquela etapa são destacados na grade. Também é possível usar o botão **Mostrar todos** para interromper a animação e exibir todos os passos imediatamente.

### Compactação do arquivo

O botão **Compactar arquivo** cria um novo vetor de bytes e copia somente os registros válidos. Com isso, registros excluídos e sobras de espaço são removidos do arquivo.

O cabeçalho, com o último ID utilizado, é preservado. A interface informa o tamanho do arquivo antes e depois da compactação e registra no passo a passo quais produtos foram copiados.

### Download do arquivo

O botão **Baixar .db** cria um `Blob` com o conteúdo atual do vetor de bytes e inicia o download de um arquivo chamado `produtos.db`. Isso permite guardar uma cópia do arquivo binário produzido pela aplicação.

### Apagar o arquivo

O botão **Apagar arquivo** solicita confirmação e substitui o conteúdo atual por um novo vetor contendo apenas o cabeçalho. O último ID usado volta a ser zero e todos os produtos armazenados são removidos.

### Produtos de exemplo

O botão **Carregar exemplos** insere cinco produtos prontos para facilitar a demonstração da aplicação:

- Caderno 10 matérias;
- Pão de Queijo 1 kg;
- Caneta Esferográfica Azul;
- Detergente Neutro 500 ml;
- Fone de Ouvido Bluetooth.

## Validações implementadas

A classe `Validacao` verifica os dados digitados antes da inclusão ou alteração de um produto.

- O nome é obrigatório e pode ter no máximo 60 caracteres;
- a categoria é obrigatória e pode ter no máximo 40 caracteres;
- o preço deve ser numérico, não pode ser negativo e pode ter até duas casas decimais;
- o preço máximo permitido é R$ 99.999,99;
- o estoque deve ser um número inteiro entre 0 e 999.999;
- o ID deve ser um número inteiro maior que zero;
- o preço aceita a escrita com vírgula usada no padrão brasileiro, como `12,50`;
- os campos inválidos recebem uma mensagem específica e foco para facilitar a correção.

A aplicação também utiliza os recursos de acessibilidade do HTML, como `label`, `aria-live`, `aria-selected`, `aria-invalid`, `aria-describedby` e navegação por teclado nas abas e na grade de bytes.

## Classes e arquivos criados

### `ByteStream.js`

Biblioteca de apoio para escrever e ler bytes. Possui métodos para `byte`, `short`, `int`, `long`, `boolean`, `char`, `float`, `double`, strings UTF-8 e datas.

### `Produto.js`

Representa um produto e define os métodos para converter um produto em bytes e reconstruir um produto a partir de bytes. Também contém métodos para formatar a data e mapear os campos do registro para a visualização.

### `Arquivo.js`

Implementa o arquivo lógico de produtos. É responsável por carregar e salvar o vetor no `localStorage`, validar a estrutura do arquivo, criar, ler, alterar, excluir, buscar, percorrer e compactar registros.

### `Validacao.js`

Concentra as regras de validação dos produtos e dos IDs informados nos formulários.

### `Visualizacao.js`

Constrói a grade colorida de bytes, identifica os campos de cada registro, exibe os detalhes de um byte e controla os destaques da última operação.

### `app.js`

Inicializa a aplicação, conecta os eventos da interface às operações do arquivo, atualiza a tabela, controla as abas, apresenta as mensagens e gerencia as operações especiais.

### `index.html`

Define a estrutura da página, os formulários das operações CRUD, a tabela de produtos, a grade do arquivo, os botões e os textos explicativos.

### `style.css`

Define o layout visual, a responsividade, as cores dos campos da grade, os cartões, a tabela, as mensagens e os estados dos controles.

## Fluxo de execução

Ao abrir a página, o arquivo `aeds3-tp4-produtos.db` é procurado no `localStorage`. Caso ainda não exista, a aplicação cria um vetor contendo somente os 4 bytes do cabeçalho.

Em seguida, a aplicação lê o vetor e atualiza a tabela de produtos, as categorias sugeridas e a grade de bytes. Cada operação realizada pelo usuário modifica o vetor, salva o conteúdo no `localStorage` e redesenha a interface.

A página também escuta o evento `storage`. Se o arquivo for alterado em outra aba do navegador, a tela atual é atualizada para refletir os bytes mais recentes.

## Demonstração em vídeo

**Link do vídeo:** [link do vídeo](https://youtu.be/1rqNCgwb71Q)

Sugestão de roteiro para a demonstração:

1. abrir a página e explicar a estrutura geral;
2. incluir um produto;
3. mostrar o registro criado na tabela e na grade de bytes;
4. buscar o produto por ID ou por parte do nome;
5. alterar algum campo e mostrar o comportamento do registro;
6. excluir logicamente um produto e destacar a lápide `*`;
7. compactar o arquivo e explicar a remoção dos registros excluídos;
8. clicar em um byte e mostrar os detalhes exibidos pela visualização.

### Capturas adicionais da demonstração


<img src="relatorio_tp4_assets/04-alteracao-e-passo-a-passo.png" alt="Passo a passo da última operação">


<img src="relatorio_tp4_assets/08-detalhe-byte.png" alt="Detalhes de um byte selecionado">



<img src="relatorio_tp4_assets/07-compactacao.png" alt="Compactação do arquivo de produtos">

## Checklist

- **A página web com a visualização interativa do CRUD de produtos foi criada?** <br> 
  **Sim.** A página está implementada em `TP4/index.html`, com os arquivos JavaScript e CSS correspondentes. Ela permite incluir, buscar, alterar e excluir produtos e visualizar o arquivo em bytes.

- **Há um vídeo de até 5 minutos demonstrando o uso da visualização?** 
   **Sim.** Em: https://youtu.be/1rqNCgwb71Q
  
- **O trabalho foi criado apenas com HTML, CSS e JS?**  <br>
  **Sim.** A aplicação foi desenvolvida somente com HTML para a estrutura da página, CSS para a estilização e JavaScript para a implementação do CRUD, da persistência no localStorage, da serialização dos produtos e da visualização dos bytes.

- **O relatório do trabalho foi entregue no APC?** 

  Justificativa, se necessário: ______________________________________________________________________

- **O trabalho está completo e funcionando sem erros de execução?** <br>

  **Sim.** O trabalho apresenta uma página web funcional com as operações de inclusão, busca, alteração e exclusão de produtos. Também foram implementadas a persistência no localStorage, a visualização interativa do arquivo em bytes, o passo a passo das operações, a compactação do arquivo, o download do arquivo .db, as validações dos campos e o carregamento de produtos de exemplo. Durante a execução e os testes realizados, não foram observados erros de execução.


- **O trabalho é original e não a cópia de um trabalho de outro grupo?** 

  **Sim.** O trabalho foi desenvolvido pelo próprio grupo, a partir do enunciado da disciplina e dos conhecimentos trabalhados em AEDS III. A implementação possui organização, interface, visualização de bytes, mensagens, validações e operações especiais desenvolvidas especificamente para este projeto.


