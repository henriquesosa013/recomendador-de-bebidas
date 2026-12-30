# Recomendador de bebidas

Você descreve uma sensação, como "azedinho, bem gelado, com limão", e recebe três drinks que combinam com ela, com o motivo da escolha e a receita em português.

![Pedido "Quero um drink doce e com muito álcool" e os três drinks recomendados, com motivo e receita](docs/demo-doce-forte.gif)

É um projeto de estudo de embeddings e RAG. Os modelos rodam no próprio computador, pelo [Ollama](https://ollama.com), sem API paga.

## Como funciona

1. **Regras:** o código lê o pedido e separa as preferências: doçura, força, temperatura, sensações e destilado.
2. **Busca:** o pedido vira um vetor (`bge-m3`), e o [Qdrant](https://qdrant.tech), um banco vetorial com 1.433 bebidas, devolve as mais parecidas entre as que cumprem as exigências. A nota final soma essa semelhança com as preferências cumpridas.
3. **Filtro de assunto:** pedidos que não são de bebida, como "quero uma pizza", recebem um aviso no lugar de drinks.
4. **Explicação:** a LLM (`qwen2.5:3b`) escreve uma frase para cada drink, usando só os fatos recebidos.
5. **Conferência:** o código recusa textos que inventam sabores ou contradizem os dados. Depois de três tentativas reprovadas, ele mesmo escreve o motivo.

O perfil de cada bebida (doçura, força e sensações) é calculado por código a partir dos ingredientes. A LLM só escreve texto: ela não escolhe os drinks nem define suas características.

### Exigências e gostos

O pedido tem dois tipos de preferência, e cada um é tratado em um lugar:

| Tipo | Exemplos | Onde |
| --- | --- | --- |
| Exigência | "sem gin", "com vodka", "forte" | Filtro do Qdrant: quem não cumpre fica de fora |
| Gosto | "doce", "gelado", "cremoso" | Nota: quem cumpre sobe na lista |

- "Com vodka" pede pelo menos 2 cl. "Sem gin" recusa qualquer quantidade, até dentro de um licor.
- Se faltarem bebidas, a busca se repete sem a força e depois sem o destilado pedido, e a resposta avisa o que faltou. A recusa nunca é retirada, mesmo que venham menos de três drinks.
- Uma bebida citada pelo nome vem primeiro, mesmo fora do filtro. "Um negroni sem gin" traz o Negroni, com o aviso de que leva gin.

### Por que 500 candidatas

O Qdrant devolve as 500 bebidas mais parecidas que passam no filtro, e a nota reordena essas. Acertos no gabarito, com 20 pedidos:

| Busca | Entre os 3 primeiros | Entre os 5 primeiros |
| --- | --- | --- |
| Antes: base inteira, sem filtro | 49 de 60 | 78 de 98 |
| Filtro, 100 candidatas | 47 de 60 | 75 de 98 |
| Filtro, 300 candidatas | 49 de 60 | 78 de 98 |
| **Filtro, 500 candidatas** | **49 de 60** | **78 de 98** |
| Filtro, 1.500 candidatas | 49 de 60 | 78 de 98 |

Com 100, "algo muito doce e refrescante, sem acidez e com bastante álcool" perde as bebidas certas: 609 são fortes, e as que também cumprem os gostos não estão entre as 100 mais parecidas. Com 300 o gabarito não muda, mas o mesmo pedido escrito de outro jeito ainda falha. Com 500, os três primeiros foram os mesmos de antes também em 18 pedidos fora do gabarito.

## Como rodar

Você precisa do Node.js 22.9 ou mais novo, do Ollama aberto e do Docker, que roda o Qdrant.

```bash
git clone https://github.com/henriquesosa013/recomendador-de-bebidas.git
cd recomendador-de-bebidas
npm install
ollama pull bge-m3
ollama pull qwen2.5:3b
docker compose up -d qdrant   # liga só o Qdrant
```

As receitas não estão no repositório. Gere a base uma vez, nesta ordem:

```bash
npm run dados:baixar      # baixa o dataset
npm run dados:amostra     # escolhe 1.450 bebidas
npm run dados:enriquecer  # calcula os perfis e escreve as descrições
npm run dados:embeddings  # gera os vetores
npm run dados:qdrant      # salva as bebidas, os vetores e os campos do filtro no Qdrant
```

O terceiro comando é o mais demorado. Ele salva a cada bebida, então pode ser interrompido e retomado. Bebidas com a descrição reprovada na conferência ficam de fora, e nesse caso ele termina com erro: siga para o próximo comando mesmo assim.

Algumas receitas com preparo fora do padrão podem aparecer sem o modo de preparo, porque a tradução delas foi escrita à mão e também não está no repositório.

Depois, inicie e abra <http://localhost:3000>:

```bash
npm start
```

Para mudar a porta, os modelos ou o limite de pedidos, copie `.env.example` para `.env`.

### Com Docker

Com a base já gerada e o Ollama aberto, este comando liga o programa e o Qdrant juntos, sem `npm start`:

```bash
docker compose up -d --build   # abre em http://localhost:3000
docker compose down            # desliga; os dados do Qdrant continuam salvos
```

O Ollama fica fora do Docker para usar a placa de vídeo. No Linux, ele precisa aceitar conexões do Docker: inicie com `OLLAMA_HOST=0.0.0.0` e bloqueie a porta 11434 no firewall para quem é de fora.

## API

`POST /recomendar`

```json
{ "pedido": "algo defumado e forte" }
```

O pedido deve ter de 3 a 300 caracteres. A resposta traz `recomendacoes`, e cada item tem `titulo`, `motivo`, `docura`, `forca`, `sensacoes`, `ingredientes`, `receita` e `nota`, entre outros campos. Quando não há o que recomendar, a lista vem vazia e o campo `aviso` explica por quê.

Cada endereço de IP pode fazer 10 pedidos por minuto. Depois disso, a resposta é `429`.

`GET /health` diz se o Ollama e o Qdrant estão prontos: `200` se está tudo bem, `503` se não.

```json
{ "status": "ok", "servicos": { "ollama": "ok", "qdrant": "ok" } }
```

## Testes

```bash
npm test               # não precisa do Ollama, do Qdrant nem da base
npm run avaliar:busca  # mede a busca; precisa dos três
npm run avaliar:busca -- 100  # mede com outro número de candidatas
```

## Organização

| Pasta | Conteúdo |
| --- | --- |
| `src/servicos` | Busca, recomendação e conversa com o Ollama e o Qdrant |
| `src/utils` | Regras: perfil, interpretação do pedido, conferência dos textos e receitas |
| `src/cadastro` | Ingredientes, expressões e apelidos conhecidos |
| `scripts` | Preparação da base e avaliação |
| `public` | Página em HTML, CSS e JavaScript puros |
| `docs` | Imagem deste README |
| `testes` | Testes automáticos e respostas esperadas da busca |

## Limitações

- Todas as bebidas da base têm álcool.
- Não use como garantia em caso de alergia: a recusa de um destilado depende das frases que o código reconhece.
- Pedidos como "encorpado" ou "para beber devagar" ainda não têm regra própria.
- Um pedido "azedo" ainda pode trazer uma bebida doce.

## Dados

As receitas vêm do dataset [cocktails_recipe](https://huggingface.co/datasets/erwanlc/cocktails_recipe), com conteúdo do site Difford's Guide. Por isso, nem elas nem os arquivos gerados a partir delas são publicados aqui.
