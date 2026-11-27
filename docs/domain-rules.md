# Regras de domínio

Fonte da verdade do comportamento esperado da API. Os testes de integração (ver [`test-scenarios.md`](test-scenarios.md)) conferem estas regras. Se a implementação divergir deste documento, o documento vence, a não ser que ele seja alterado de propósito.

Origem: enunciado em `docs/challenge/Avaliacao Outsera - Back-End.md`. Os dados de avaliação serão **outros CSVs**, então nenhuma regra pode depender do conteúdo do CSV atual.

## Entrada: o CSV

- Codificação UTF-8. Um arquivo com bytes inválidos em UTF-8 é um CSV inválido, em vez de ser aceito com caracteres corrompidos.
- Separador `;`. Aspas são texto comum: não há campos entre aspas, e um `;` entre aspas continua separando colunas.
- Cabeçalho obrigatório e estrito: exatamente `year;title;studios;producers;winner`, nesta ordem, em minúsculas. O BOM e os espaços nas pontas de cada nome são ignorados. Coluna ausente, extra, renomeada ou fora de ordem torna o CSV inválido.
- Pode ter BOM no início, finais de linha `\n` ou `\r\n` e linhas em branco. Tudo isso é aceito.
- Linha em branco é a vazia ou só com espaços. É ignorada em qualquer posição, inclusive antes do cabeçalho. O cabeçalho é a primeira linha que não está em branco.
- Cada linha de dados tem exatamente 5 colunas.

### Campos

| Campo | Regra |
|---|---|
| `year` | Espaços nas pontas são removidos. Depois disso, só dígitos (`0` a `9`), com valor até o maior inteiro seguro (9007199254740991). Vazio, negativo, `1990.0` e `1e3` são inválidos |
| `title` | Texto. Espaços nas pontas são removidos. Pode ficar vazio |
| `studios` | Lista separada por `,`. Cada nome tem os espaços das pontas removidos e os repetidos no meio colapsados em um. Nomes vazios são descartados. O mesmo nome repetido na linha conta uma vez, e a comparação diferencia maiúsculas de minúsculas |
| `producers` | Lista separada por `,` e pela palavra `and` (ver "Separação de produtores"). Nomes vazios são descartados. Pode ficar vazia |
| `winner` | `yes`, sem diferenciar maiúsculas de minúsculas e ignorando espaços, é vencedor. Vazio ou qualquer outro valor é indicado, não vencedor |

### Separação de produtores

- Separadores: a vírgula e a palavra `and` isolada, em minúsculas. `and` é isolada quando tem, de cada lado, um espaço, uma vírgula ou o início ou fim do campo. Dentro de um nome (`Anderson`, `Brandon`) não separa.
- Cada nome tem os espaços das pontas removidos e os espaços repetidos no meio colapsados em um. Os pedaços vazios são descartados.
- Exemplo: `Bob Cavallo, Joe Ruffalo and Steve Fargnoli` vira `Bob Cavallo`, `Joe Ruffalo` e `Steve Fargnoli`.
- Vírgula antes do `and` (presente no CSV do desafio): `Eric Fellner, and Tom Hooper` vira `Eric Fellner` e `Tom Hooper`, e nunca `and Tom Hooper`. O mesmo vale para `A,and B`.
- Expressão de referência, aplicada ao campo antes de remover espaços: `/,|(?<=^|[\s,])and(?=$|[\s,])/`.
- Um filme com N produtores conta para cada um deles.
- O mesmo nome repetido na mesma linha conta uma vez.
- A comparação de nomes diferencia maiúsculas de minúsculas. `ann` e `Ann` são produtores diferentes.
- **Limitação aceita:** o split é simples. `Sid and Marty Krofft and Jimmy Miller` vira três pessoas, mesmo que "Sid and Marty Krofft" seja um nome só. Não há tratamento de casos especiais.

### CSV inválido

A aplicação **falha no startup** com uma mensagem em português que diz o motivo e, quando couber, o número da linha. Não responde com dados parciais. A mensagem contém o trecho abaixo, que é o conferido pelos testes. `N` é o número da linha.

| Caso | Trecho da mensagem |
|---|---|
| Arquivo inexistente ou ilegível | `não foi possível ler o arquivo CSV` |
| Arquivo que não está em UTF-8 | `o arquivo CSV não está em UTF-8` |
| Cabeçalho diferente do definido em "Entrada: o CSV" | `cabeçalho inválido` |
| Linha de dados com número de colunas diferente de 5 | `linha N: esperadas 5 colunas` |
| `year` inválido (ver "Campos") | `linha N: year inválido` |

- `N` é a linha física do arquivo, a partir de 1, contando o cabeçalho e as linhas em branco. Sem linhas em branco antes, o cabeçalho é a linha 1.
- A linha `;;;;` não está em branco: tem 5 colunas e `year` vazio, então é inválida.

Não são erros, e são tratados como dados vazios: arquivo com zero bytes, arquivo só com linhas em branco e arquivo só com o cabeçalho.

### Ids

Os ids de filmes, produtores e estúdios começam em 1 e são sequenciais em cada tabela.

- **Filmes:** na ordem das linhas de dados do arquivo.
- **Produtores e estúdios:** na ordem da primeira aparição do nome, percorrendo as linhas do arquivo e, dentro de cada linha, os nomes da esquerda para a direita. Um nome repetido não consome id.

## Cálculo dos intervalos

1. **Só vencedores** entram. Filmes indicados que não venceram são ignorados, mesmo que o produtor tenha vencido em outros anos.
2. Para cada produtor, ordena-se suas vitórias por ano. Cada filme vencedor é uma vitória, mesmo que duas sejam no mesmo ano.
3. Para cada par de vitórias **adjacentes**, existe um intervalo: `interval = followingWin - previousWin`.
   - Produtor com N vitórias gera N-1 intervalos. Com 3 vitórias (2000, 2005, 2015) gera 5 e 10, e **não** 15.
   - Produtor com uma vitória não gera intervalo.
   - Duas vitórias no mesmo ano geram intervalo 0.
4. `min` é o conjunto de **todos** os intervalos com o menor valor. `max` é o conjunto de **todos** os intervalos com o maior valor.
5. Um intervalo é uma entrada. Se o mesmo produtor tem dois intervalos empatados no valor mínimo (2000, 2005, 2010 geram 5 e 5), ele aparece **duas vezes** em `min`, uma por intervalo.
6. Se existe um único intervalo no total, ele aparece em `min` e em `max`.
7. Sem nenhum intervalo (nenhum vencedor, ou nenhum produtor com 2 vitórias), `min` e `max` são listas vazias.

### Ordem das listas

Determinística, para a resposta ser estável e testável. Dentro de `min` e de `max`: por `previousWin` crescente, depois `followingWin` crescente, depois `producer` em ordem alfabética (comparação simples de texto, sem considerar o idioma).

### Formato de cada entrada

| Campo | Significado |
|---|---|
| `producer` | Nome do produtor, já normalizado |
| `interval` | `followingWin - previousWin` |
| `previousWin` | Ano da vitória anterior |
| `followingWin` | Ano da vitória seguinte |

## Resultado do CSV do desafio

Conferido por um cálculo independente sobre `docs/challenge/Movielist.csv` (42 vencedores, 4 produtores com 2 vitórias ou mais, 4 intervalos no total):

```json
{
  "min": [{ "producer": "Joel Silver", "interval": 1, "previousWin": 1990, "followingWin": 1991 }],
  "max": [{ "producer": "Matthew Vaughn", "interval": 13, "previousWin": 2002, "followingWin": 2015 }]
}
```

Este valor vale **somente** para o CSV atual. A implementação não pode conhecê-lo.

## Consultas de filmes, produtores e estúdios

Valem para as listas de [`api-contract.md`](api-contract.md).

### Busca normalizada

Usada em `title` e `name`. O mesmo tratamento é aplicado ao dado, na carga, e ao termo buscado:

1. Decomposição Unicode NFD e remoção das marcas (`\p{M}`), o que tira os acentos.
2. Minúsculas.
3. Espaços repetidos colapsados em um e pontas removidas.

- A busca encontra o termo em qualquer posição: `offe` e `JOFFE` encontram `Roland Joffé`.
- Nenhum caractere é curinga: `%` e `_` são texto comum.
- Termo vazio depois de normalizado é inválido.
- A normalização serve só à busca. As respostas trazem o texto original, e a identidade dos nomes não muda: `Ann` e `ann` continuam produtores diferentes, e a busca `ann` encontra os dois.
- **Limitação aceita:** letras sem decomposição, como `ł`, `ø`, `æ` e `ß`, não são convertidas.

### Ordem

- Filmes: `year`, depois `title`, depois `id`.
- Produtores e estúdios: `name`, em comparação simples de texto.
- Produtores e estúdios dentro de um filme: `name`.

## O que está fora do escopo

- Normalizar grafias diferentes do mesmo nome (`Joel Silver` e `Joel  Silver ` são o mesmo, mas `joel silver` não).
- Considerar estúdios no cálculo. A coluna `studios` é gravada, mas não participa.
- Mudar os dados depois do startup. A base é carregada uma única vez.
