# Recomendador de bebidas

Você descreve uma sensação, como "azedinho, bem gelado, com limão", e recebe três drinks que combinam com ela, com o motivo da escolha e a receita em português.

É um projeto de estudo de embeddings e RAG. Os modelos rodam no próprio computador, pelo [Ollama](https://ollama.com), sem API paga.

## Como funciona

1. **Regras:** o código lê o pedido e separa as preferências: doçura, força, temperatura e sensações.
2. **Busca:** o pedido vira um vetor (`bge-m3`) e é comparado com os vetores de 296 bebidas por similaridade de cosseno. A nota final soma essa semelhança com as preferências cumpridas.
3. **Filtro de assunto:** pedidos que não são de bebida, como "quero uma pizza", recebem um aviso no lugar de drinks.
4. **Explicação:** a LLM (`qwen2.5:3b`) escreve uma frase para cada drink, usando só os fatos recebidos.
5. **Conferência:** o código recusa textos que inventam sabores ou contradizem os dados. Depois de três tentativas reprovadas, ele mesmo escreve o motivo.

O perfil de cada bebida (doçura, força e sensações) é calculado por código a partir dos ingredientes. A LLM só escreve texto: ela não escolhe os drinks nem define suas características.

## Resultados

A busca foi medida com 20 pedidos e uma lista de bebidas certas para cada um:

| Medida | Acertos |
| --- | --- |
| Top 3 | 52 de 60 (87%) |
| Top 5 | 82 de 100 (82%) |

A lista de respostas certas foi montada com ajuda de IA, a partir do título e da receita. Ela não foi validada por um bartender, e algumas regras da busca foram corrigidas depois da primeira medição. Os números servem para comparar versões do projeto, não como prova de qualidade.

## Como rodar

Você precisa do Node.js 22.9 ou mais novo e do Ollama aberto.

```bash
git clone https://github.com/henriquesosa013/recomendador-de-bebidas.git
cd recomendador-de-bebidas
npm install
ollama pull bge-m3
ollama pull qwen2.5:3b
```

As receitas não estão no repositório. Gere a base uma vez, nesta ordem:

```bash
npm run dados:baixar      # baixa o dataset
npm run dados:amostra     # escolhe 300 bebidas
npm run dados:enriquecer  # calcula os perfis e escreve as descrições
npm run dados:embeddings  # gera os vetores
```

O terceiro comando é o mais demorado. Ele salva a cada bebida, então pode ser interrompido e retomado. Bebidas com a descrição reprovada na conferência ficam de fora, e nesse caso ele termina com erro: siga para o próximo comando mesmo assim.

Algumas receitas com preparo fora do padrão podem aparecer sem o modo de preparo, porque a tradução delas foi escrita à mão e também não está no repositório.

Depois, inicie e abra <http://localhost:3000>:

```bash
npm start
```

Para mudar a porta ou os modelos, copie `.env.example` para `.env`.

## API

`POST /recomendar`

```json
{ "pedido": "algo defumado e forte" }
```

O pedido deve ter de 3 a 300 caracteres. A resposta traz `recomendacoes`, e cada item tem `titulo`, `motivo`, `docura`, `forca`, `sensacoes`, `ingredientes`, `receita` e `nota`, entre outros campos. Quando não há o que recomendar, a lista vem vazia e o campo `aviso` explica por quê.

## Testes

```bash
npm test               # não precisa do Ollama nem da base
npm run avaliar:busca  # mede a busca; precisa dos dois
```

## Organização

| Pasta | Conteúdo |
| --- | --- |
| `src/servicos` | Busca, recomendação e conversa com o Ollama |
| `src/utils` | Regras: perfil, interpretação do pedido, conferência dos textos e receitas |
| `src/cadastro` | Ingredientes, expressões e apelidos conhecidos |
| `scripts` | Preparação da base e avaliação |
| `public` | Página em HTML, CSS e JavaScript puros |
| `testes` | Testes automáticos e respostas esperadas da busca |

## Limitações

- Todas as bebidas da base têm álcool.
- Um pedido "azedo" ainda pode trazer uma bebida doce.
- Os vetores ficam na memória, o que basta para 296 bebidas. O próximo passo é um banco vetorial.

## Dados

As receitas vêm do dataset [cocktails_recipe](https://huggingface.co/datasets/erwanlc/cocktails_recipe), com conteúdo do site Difford's Guide. Por isso, nem elas nem os arquivos gerados a partir delas são publicados aqui.
