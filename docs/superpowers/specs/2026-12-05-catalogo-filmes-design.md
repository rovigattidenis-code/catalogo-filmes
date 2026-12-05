# Catálogo de Filmes em Streaming — Design

Data: 2026-12-05

## Intenção e porquê

Primeiro projeto de programação do usuário, feito durante um curso, **para aprender**.
O usuário é leigo. O app roda só no computador dele e só ele usa.

O sucesso é **o usuário entender e conseguir terminar o projeto**. O código deve ser
legível por um iniciante: poucos arquivos, sem mágica e com comentários em português
onde a ideia não for óbvia.

O app é um catálogo dos filmes disponíveis nos streamings do Brasil, com dados da API
do TMDB. O coração do app é **sugerir o próximo filme** a partir dos filmes que o usuário
marcou como assistidos (👍 gostei / 👎 não gostei).

## Objetivos

- Navegar e buscar filmes disponíveis em streaming no Brasil, vendo onde cada um está.
- Marcar filmes como "assisti e gostei" ou "assisti e não gostei".
- Receber sugestões baseadas nos filmes marcados com 👍.
- Rodar abrindo o `index.html` com dois cliques, sem instalar nada.

## Fora do escopo

- Login, contas e vários usuários.
- Publicar na internet.
- Ler automaticamente o histórico da Netflix, do Prime Video ou de outros serviços (é impossível: esses serviços não compartilham o histórico).
- Filtrar pelos serviços que o usuário assina. **Decisão do usuário:** mostrar tudo, com a indicação de onde cada filme está.

## O que faria o projeto fracassar (mesmo funcionando)

- Código complexo demais para um iniciante ler e entender.
- Exigir instalação de ferramentas, comandos no terminal ou etapa de build.

## Restrições

- **Tecnologia (escolha do usuário, abordagem A):** HTML + CSS + JavaScript puro.
  Sem frameworks, sem bibliotecas, sem npm e sem build.
- **Abrir com dois cliques (`file://`):** por isso **não usar módulos ES** (`type="module"`),
  que o navegador bloqueia em `file://`. Usar `<script>` comuns, carregados em ordem.
- **API do TMDB:** https://developer.themoviedb.org. A API aceita chamadas direto do
  navegador (CORS liberado). Usar `language=pt-BR` e `region`/`watch_region=BR`.
- **Chave do TMDB:** fica em `config.js`, separada do código. O repositório traz um
  `config.exemplo.js` para o usuário copiar e preencher. Se a chave faltar ou for
  inválida, o app mostra uma mensagem clara explicando como configurar.
- **Crédito obrigatório:** o rodapé deve exibir "Dados de onde assistir: JustWatch" e
  o aviso de uso do TMDB, conforme os termos da API.
- **Limite da API:** cada busca do `/discover` devolve no máximo 500 páginas. O catálogo
  é navegado por filtros e páginas, não como uma lista infinita completa.

## Abordagens consideradas

| Abordagem | Vantagem | Desvantagem |
|---|---|---|
| **A) HTML + CSS + JS puro** ✅ escolhida | Nada para instalar, abre no navegador e cada linha é legível | A lista fica salva no navegador e se perde se ele for limpo (resolvido com exportar/importar) |
| B) React + Vite | Padrão do mercado | Exige Node, terminal e muitos conceitos novos; um leigo trava na configuração |
| C) Python + Streamlit | Python é amigável | Pouco controle visual; o catálogo de pôsteres fica com cara de planilha |

**Por que A:** é o caminho com menos obstáculos entre o iniciante e o resultado, e o que
ele aprender ali serve depois se quiser migrar para React.

## Telas (decisão do usuário: três abas)

Topo fixo com três abas. Rodapé com os créditos.

### ⭐ Sugestões (aba inicial)
- As sugestões aparecem agrupadas por filme curtido: "Porque você gostou de *X*", com
  uma fileira de pôsteres em cada grupo.
- Cada pôster mostra as etiquetas dos serviços onde o filme está.
- Se ainda não houver nenhum 👍, mostrar uma mensagem amigável: "Marque filmes que você já
  viu no Catálogo para receber sugestões", com um botão que leva ao Catálogo.

### 🎬 Catálogo
- Campo de busca por nome.
- Filtros: serviço de streaming (lista vinda do TMDB para o Brasil, com a opção "Todos") e gênero.
- Sem busca digitada, mostra os filmes populares disponíveis em streaming no Brasil
  (`/discover/movie`), em grade de pôsteres com um botão "Carregar mais".
- **Busca por nome** (`/search/movie`): mostra todos os resultados, inclusive filmes fora
  de streaming, porque o usuário pode querer marcar um filme visto no cinema. Os filmes
  fora de streaming aparecem com a indicação "Fora do streaming no Brasil".
- **Decisão minha:** enquanto houver texto na busca, os filtros de serviço e gênero ficam
  desativados (acinzentados), com a nota "Filtros valem só sem busca". A busca do TMDB
  não aceita esses filtros, e misturar as duas coisas confundiria um iniciante.
  Ao apagar a busca, os filtros voltam a funcionar.

### ✅ Meus filmes
- Duas listas: 👍 Gostei e 👎 Não gostei.
- Permite trocar a marcação ou remover o filme.
- Botões **Exportar minha lista** (baixa um arquivo `.json`) e **Importar lista**.
- **Decisão minha, importar = juntar (nunca apagar):** os filmes do arquivo são somados
  à lista atual. Se o mesmo filme estiver nos dois, vale a marcação com a `data` mais
  recente. Um arquivo inválido ou de outro formato é recusado com uma mensagem, e a lista
  atual não é alterada. Assim, importar nunca faz o usuário perder marcações.

### Detalhe do filme (janela por cima, abre ao clicar em qualquer pôster)
- Pôster, título, ano, gêneros, duração, nota e sinopse.
- "Onde assistir": etiquetas com o nome ou logo de cada serviço.
- Botões 👍 Assisti e gostei / 👎 Assisti e não gostei (mostram o estado atual e podem ser desmarcados).

## Como as sugestões funcionam

1. Para cada filme com 👍, buscar `/movie/{id}/recommendations` (primeira página).
2. Para cada filme com 👎, buscar o mesmo endpoint.
3. Cada candidato recebe uma **pontuação**: +1 para cada filme 👍 que o recomenda e −1 para
   cada filme 👎 que o recomenda. Candidatos com pontuação ≤ 0 saem da lista.
4. Remover os filmes que o usuário já marcou (👍 ou 👎).
5. Manter só os candidatos disponíveis em streaming no Brasil. Consultar
   `/movie/{id}/watch/providers` e olhar a parte `BR`.
6. Agrupar por filme curtido, com os curtidos mais recentes primeiro. Dentro de cada grupo,
   ordenar por pontuação e depois por popularidade. Um filme sugerido aparece só no grupo
   do primeiro filme curtido que o trouxe, para não repetir.

**Limites (decisão minha), para o app continuar rápido mesmo com muitos filmes marcados:**
- Usar só os **10 filmes 👍 mais recentes** para gerar os grupos, ou seja, no máximo 10
  grupos "Porque você gostou de…".
- Usar só os **20 filmes 👎 mais recentes** para a penalidade.
- Isso dá no máximo cerca de 30 buscas de recomendações e algumas centenas de consultas
  de "onde assistir" na primeira vez. Depois, o cache de 24h evita repeti-las.
- Fazer as chamadas em lotes pequenos (por exemplo, 5 de cada vez), e não todas juntas,
  para respeitar o limite de uso da API. Mostrar "Carregando sugestões…" enquanto isso.

## O que conta como "disponível em streaming"

**Decisão minha:** contam as categorias `flatrate` (assinatura), `free` e `ads` (grátis com
anúncios). Aluguel e compra (`rent`, `buy`) **não contam**, porque o app é sobre o que já
dá para assistir no streaming.

## Dados guardados no computador (`localStorage`)

- `meusFilmes`: lista de `{ id, titulo, poster, ano, avaliacao: "gostei" | "naoGostei", data }`.
- Cache das respostas da API de "onde assistir" e de recomendações, com validade de 24 horas,
  para economizar chamadas e deixar o app rápido.

## Organização dos arquivos (proposta)

```
index.html          estrutura das três abas e da janela de detalhe
estilo.css          aparência (tema escuro, grade de pôsteres)
config.exemplo.js   modelo da chave do TMDB (o usuário copia para config.js)
config.js           chave real (o usuário cria)
js/api.js           todas as chamadas ao TMDB e o cache
js/armazenamento.js leitura e gravação de "Meus filmes", exportar e importar
js/sugestoes.js     lógica das sugestões
js/telas.js         desenho das abas, cards e janela de detalhe
js/app.js           ponto de partida: liga tudo
LEIA-ME.md          como pegar a chave do TMDB e abrir o app
```

## Deixado para quem for construir

- Detalhes visuais (cores, espaçamentos, fontes), dentro de um tema escuro com pôsteres em destaque.
- Mensagens de erro e de carregamento.
- Tamanho das imagens do TMDB.
- Se a grade do Catálogo também mostra as etiquetas de streaming (exige uma chamada extra
  por filme, usando o cache) ou só a janela de detalhe.
