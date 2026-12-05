# Catálogo de Filmes em Streaming — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir um app local (HTML + CSS + JS puro) com três abas (Sugestões, Catálogo e Meus filmes) que mostra filmes em streaming no Brasil via TMDB e sugere filmes a partir das marcações 👍/👎 do usuário.

**Architecture:** São scripts clássicos (`<script>` comuns, sem `type="module"`), carregados em ordem pelo `index.html`. Cada arquivo define funções globais com nomes únicos. A lógica pura (armazenamento, cache, pontuação das sugestões) fica separada do código que mexe na tela, para poder ser testada no Node. As telas são verificadas à mão no navegador.

**Tech Stack:** HTML, CSS e JavaScript (ES2020) puros, API REST do TMDB v3 e `localStorage`. Os testes rodam com um mini-executor próprio: `node testes/rodar.js` para o agente e `testes.html` para o usuário. Não usa npm.

**Spec:** `docs/superpowers/specs/2026-12-05-catalogo-filmes-design.md`

## Global Constraints

- O usuário é leigo: o código deve ser simples, legível e ter comentários em português onde a ideia não for óbvia. Nomes de funções e variáveis em português.
- Nada de frameworks, bibliotecas, npm ou etapa de build. O app abre com dois cliques no `index.html` (`file://`).
- Nada de `type="module"`, `import` ou `export`. Nomes globais nunca se repetem entre arquivos.
- Todas as chamadas ao TMDB usam `language=pt-BR`. As chamadas de catálogo e de onde assistir usam `watch_region=BR` / região `BR`.
- A autenticação usa a chave v3 do TMDB no parâmetro `api_key`, lida de `CONFIG.TMDB_CHAVE` em `config.js`. O `config.js` está no `.gitignore`, e o `config.exemplo.js` vai para o repositório.
- "Em streaming" = existe item em `flatrate`, `free` ou `ads` na parte `BR`. `rent` e `buy` não contam.
- O rodapé de todas as telas mostra: "Dados de onde assistir: JustWatch" e "Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB."
- Cache de recomendações e de onde assistir em `localStorage` com validade de 24h (`86400000` ms).
- Sugestões: usar no máximo os 10 👍 e os 20 👎 mais recentes. Chamadas à API em lotes de 5.
- Tema escuro, com pôsteres em destaque.

## Review Focus

1. **Chave ausente ou inválida (`config.js` não criado, ou HTTP 401):** o app mostra um aviso claro dizendo para seguir o `LEIA-ME.md`, e nunca fica com a tela em branco. Teste na Task 2 (`chamarTmdb` → `tipo` igual a `'semChave'` ou `'chaveInvalida'`). A Task 4 verifica o aviso na tela.
2. **`localStorage` corrompido (texto que não é JSON em `meusFilmes` ou numa chave de cache):** a leitura devolve uma lista vazia ou `null`, sem quebrar o app. Testes na Task 1 e na Task 2.
3. **Filme sem pôster (`poster_path: null`) ou sem a parte `BR` em onde assistir:** o cartão mostra um quadro com o título, e o filme conta como "fora do streaming". Testes na Task 2 (`urlImagem(null)`, `estaEmStreaming(undefined)`).
4. **Sem internet ou falha de rede durante as sugestões:** aparece a mensagem "Não foi possível carregar…" com um botão "Tentar de novo", e as abas continuam funcionando. Teste na Task 2 (`tipo` igual a `'rede'`). A Task 6 verifica a tela.
5. **Mesmo filme recomendado por vários 👍 ao mesmo tempo:** aparece em um grupo só, o do 👍 mais recente que o trouxe. Teste na Task 3.

---

### Task 0: Esqueleto, executor de testes e abas

**Files:**
- Create: `index.html`, `estilo.css`, `config.exemplo.js`, `LEIA-ME.md`, `js/app.js`, `js/telas.js`, `testes/mini-teste.js`, `testes/rodar.js`, `testes.html`, `testes/exemplo.teste.js`

**Interfaces:**
- Produces:
  - `teste(nome: string, fn: () => void | Promise<void>)`, `igual(atual, esperado)` (compara com `JSON.stringify`) e `verdadeiro(valor)` em `testes/mini-teste.js`.
  - `node testes/rodar.js` carrega, em um único `vm` context e nesta ordem: `testes/mini-teste.js`, `js/armazenamento.js`, `js/api.js`, `js/sugestoes.js` (pula os arquivos que ainda não existem) e depois todos os `testes/*.teste.js`. O context recebe um `localStorage` falso (baseado em `Map`, com `getItem`/`setItem`/`removeItem`/`clear`) e um `CONFIG = { TMDB_CHAVE: 'teste' }`. O executor imprime `✔`/`✘` por teste e sai com código 1 se algum falhar.
  - `testes.html` carrega os mesmos arquivos no navegador e mostra o resultado na página.
  - `mostrarAba(nome: 'sugestoes' | 'catalogo' | 'meus')` em `js/telas.js`.
  - `index.html` carrega, em ordem: `config.js`, `js/armazenamento.js`, `js/api.js`, `js/sugestoes.js`, `js/telas.js` e `js/app.js`.

- [ ] **Step 1:** Criar `testes/mini-teste.js`, `testes/rodar.js` e `testes/exemplo.teste.js`, com `teste('soma', () => igual(1 + 1, 3))`.
- [ ] **Step 2:** Rodar `node testes/rodar.js`. Esperado: `✘ soma` e código de saída 1.
- [ ] **Step 3:** Corrigir para `igual(1 + 1, 2)`. Rodar de novo. Esperado: `✔ soma` e código de saída 0.
- [ ] **Step 4:** Criar o `index.html` com:
  - o cabeçalho de três abas (⭐ Sugestões, 🎬 Catálogo e ✅ Meus filmes), cada aba com um `<section id="aba-…">`;
  - o `<dialog id="detalhe">`;
  - o rodapé com os dois créditos exatos das Global Constraints.

  Criar também o `estilo.css` (tema escuro, aba ativa destacada e grade de pôsteres com `grid-template-columns: repeat(auto-fill, minmax(150px, 1fr))`), o `js/telas.js` com `mostrarAba` e o `js/app.js`, que liga os cliques das abas e abre em `'sugestoes'`.
- [ ] **Step 5:** Criar o `config.exemplo.js` com `const CONFIG = { TMDB_CHAVE: 'COLE_SUA_CHAVE_AQUI' };`. Criar o `LEIA-ME.md` explicando como:
  1. criar a conta no TMDB;
  2. pegar a "API Key" em Configurações → API;
  3. copiar `config.exemplo.js` para `config.js` e colar a chave;
  4. abrir o `index.html` com dois cliques;
  5. rodar os testes abrindo `testes.html`.
- [ ] **Step 6:** Verificação manual: abrir o `index.html`. As três abas trocam de conteúdo, e o rodapé mostra os dois créditos.
- [ ] **Step 7:** Commit com `git add -A && git commit -m "Cria esqueleto do app, abas e executor de testes"`.

### Task 1: Armazenamento de "Meus filmes"

**Files:**
- Create: `js/armazenamento.js` e `testes/armazenamento.teste.js`

**Interfaces:**
- Produces (tipo `FilmeMarcado = { id: number, titulo: string, poster: string|null, ano: string, avaliacao: 'gostei'|'naoGostei', data: string /* ISO */ }`):
  - `lerMeusFilmes(): FilmeMarcado[]`, que lê a chave `'meusFilmes'` e devolve `[]` se a chave não existir ou estiver corrompida.
  - `salvarMeusFilmes(lista: FilmeMarcado[]): void`
  - `marcarFilme(filme: {id, titulo, poster, ano}, avaliacao, agora = new Date().toISOString()): FilmeMarcado[]`, que substitui uma marcação anterior do mesmo `id`, salva e devolve a lista.
  - `desmarcarFilme(id: number): FilmeMarcado[]`
  - `avaliacaoDe(id: number): 'gostei'|'naoGostei'|null`
  - `listaEhValida(dados: any): boolean`
  - `juntarListas(atual: FilmeMarcado[], importada: FilmeMarcado[]): FilmeMarcado[]`
  - `textoParaExportar(lista: FilmeMarcado[]): string`, que devolve `JSON.stringify(lista, null, 2)`.

- [ ] **Step 1: Escrever os testes que devem falhar.** Chamar `localStorage.clear()` no início de cada teste.
  - `lerMeusFilmes vazio` → `igual(lerMeusFilmes(), [])`
  - `lerMeusFilmes corrompido`: com `localStorage.setItem('meusFilmes', '{quebrado')`, o resultado é `[]`.
  - `marcarFilme salva`: depois de `marcarFilme({id: 1, titulo: 'A', poster: null, ano: '2020'}, 'gostei', '2026-01-01T00:00:00Z')`, vale `lerMeusFilmes()[0].avaliacao === 'gostei'` e o tamanho da lista é 1.
  - `marcarFilme troca a avaliação`: marcar o id 1 como `'gostei'` e depois como `'naoGostei'` deixa a lista com tamanho 1 e `avaliacaoDe(1) === 'naoGostei'`.
  - `desmarcarFilme` → depois de desmarcar, `avaliacaoDe(1) === null`.
  - `listaEhValida`: `true` para `[{id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'gostei', data: '2026-01-01T00:00:00Z'}]`. `false` para `{}`, `[{id: '1'}]` e `[{...válido, avaliacao: 'talvez'}]`.
  - `juntarListas soma`: `atual = [id 1]` e `importada = [id 2]` resultam em 2 filmes.
  - `juntarListas: a mais recente vence`: `atual` tem o id 1 como `'gostei'` em `'2026-01-01…'`, e `importada` tem o id 1 como `'naoGostei'` em `'2026-02-01…'`. O resultado tem tamanho 1 e avaliação `'naoGostei'`. Na ordem inversa das datas, vence `'gostei'`.
- [ ] **Step 2:** Rodar `node testes/rodar.js`. Esperado: os testes de armazenamento falham (`lerMeusFilmes is not defined`).
- [ ] **Step 3:** Implementar as funções acima em `js/armazenamento.js`, com `try/catch` em volta do `JSON.parse`.
- [ ] **Step 4:** Rodar `node testes/rodar.js`. Esperado: todos `✔`.
- [ ] **Step 5:** Commit com `git commit -m "Adiciona armazenamento de Meus filmes"`.

### Task 2: Acesso à API do TMDB e cache

**Files:**
- Create: `js/api.js` e `testes/api.teste.js`

**Interfaces:**
- Consumes: `CONFIG.TMDB_CHAVE`
- Produces:
  - Constantes: `URL_API = 'https://api.themoviedb.org/3'`, `URL_IMAGEM = 'https://image.tmdb.org/t/p/'` e `VALIDADE_CACHE_MS = 86400000`.
  - `urlImagem(caminho: string|null, tamanho = 'w342'): string|null`
  - `lerCache(chave: string, agora = Date.now()): any|null` e `salvarCache(chave: string, valor: any, agora = Date.now()): void`. Guardam no `localStorage` com o prefixo `'cache:'` no formato `{ salvoEm, valor }`. Dados vencidos ou corrompidos devolvem `null`.
  - `estaEmStreaming(provedoresBR: object|undefined|null): boolean`
  - `servicosDe(provedoresBR): Array<{ id: number, nome: string, logo: string|null }>`, que junta `flatrate`, `free` e `ads` sem repetir `provider_id`.
  - `emLotes(itens: any[], tamanho: number, fn: (item) => Promise<any>): Promise<any[]>`, que mantém a ordem e só começa o próximo lote quando o anterior termina.
  - `class ErroTmdb extends Error { tipo: 'semChave'|'chaveInvalida'|'rede'|'outro' }`
  - `chamarTmdb(caminho: string, parametros = {}): Promise<object>`. Usa o `fetch` global e acrescenta `api_key` e `language=pt-BR`. Os erros:
    - `CONFIG` indefinido ou chave `'COLE_SUA_CHAVE_AQUI'` → `semChave`;
    - status 401 → `chaveInvalida`;
    - `fetch` rejeitado → `rede`;
    - outro status diferente de OK → `outro`.
  - Funções que usam `chamarTmdb`:
    - `obterGeneros()` → `/genre/movie/list` e devolve `[{id, name}]`.
    - `obterServicos()` → `/watch/providers/movie?watch_region=BR` e devolve `[{id, nome, logo}]`, ordenados por `display_priorities.BR`.
    - `descobrirFilmes({ servicoIds: number[], generoId: number|null, pagina: number })` → `/discover/movie` com `watch_region=BR`, `with_watch_monetization_types=flatrate|free|ads`, `with_watch_providers=servicoIds.join('|')`, `with_genres` (se houver) e `sort_by=popularity.desc`. Devolve `{ filmes, totalPaginas }`, com `totalPaginas` limitado a 500.
    - `buscarFilmes(texto, pagina)` → `/search/movie` com `region=BR` e devolve `{ filmes, totalPaginas }`.
    - `obterDetalhe(id)` → `/movie/{id}` com `append_to_response=watch/providers`.
    - `obterRecomendacoes(id)` → `/movie/{id}/recommendations` página 1, com cache na chave `recomendacoes:{id}`, e devolve `results`.
    - `obterOndeAssistir(id)` → `/movie/{id}/watch/providers`, com cache na chave `onde:{id}`, e devolve `results.BR ?? null`.
  - Na Catálogo com "Todos os serviços", quem chama passa os ids de todos os serviços de `obterServicos()`.

- [ ] **Step 1: Escrever os testes que devem falhar.** Para cada teste que usa `fetch`, substituir `globalThis.fetch` por uma função falsa.
  - `urlImagem` → `urlImagem('/a.jpg') === 'https://image.tmdb.org/t/p/w342/a.jpg'` e `urlImagem(null) === null`.
  - `cache válido`: depois de `salvarCache('x', 5, 1000)`, vale `lerCache('x', 1000 + 86400000 - 1) === 5`.
  - `cache vencido`: `lerCache('x', 1000 + 86400000 + 1) === null`.
  - `cache corrompido`: com `localStorage.setItem('cache:y', '{quebrado')`, vale `lerCache('y') === null`.
  - `estaEmStreaming`: `true` para `{flatrate: [{provider_id: 8}]}` e para `{ads: [...]}`. `false` para `{rent: [...], buy: [...]}`, `undefined` e `null`.
  - `servicosDe não repete`: `{flatrate: [{provider_id: 8, provider_name: 'Netflix', logo_path: '/n.png'}], ads: [{provider_id: 8, ...}]}` → tamanho 1, com `nome: 'Netflix'`.
  - `emLotes mantém a ordem e respeita o tamanho`: `emLotes([1, 2, 3, 4, 5, 6, 7], 5, async n => n * 2)` → `[2, 4, …, 14]`. Um contador de chamadas simultâneas nunca passa de 5.
  - `chamarTmdb sem chave`: com `CONFIG.TMDB_CHAVE = 'COLE_SUA_CHAVE_AQUI'`, a promessa é rejeitada com `tipo === 'semChave'`. Restaurar `'teste'` depois.
  - `chamarTmdb 401`: o fetch falso devolve `{ok: false, status: 401}` e o erro tem `tipo === 'chaveInvalida'`.
  - `chamarTmdb rede`: o fetch falso rejeita e o erro tem `tipo === 'rede'`.
  - `chamarTmdb monta a URL`: o fetch falso guarda a URL recebida. A URL contém `api_key=teste` e `language=pt-BR`.
  - `obterOndeAssistir usa o cache`: duas chamadas com o mesmo id fazem só uma chamada ao fetch falso.
- [ ] **Step 2:** Rodar `node testes/rodar.js`. Esperado: os testes de api falham.
- [ ] **Step 3:** Implementar `js/api.js` conforme as Interfaces.
- [ ] **Step 4:** Rodar `node testes/rodar.js`. Esperado: todos `✔`.
- [ ] **Step 5:** Commit com `git commit -m "Adiciona acesso à API do TMDB com cache"`.

### Task 3: Lógica das sugestões

**Files:**
- Create: `js/sugestoes.js` e `testes/sugestoes.teste.js`

**Interfaces:**
- Consumes: `estaEmStreaming`, `servicosDe` e `emLotes` (Task 2). O tipo `FilmeMarcado` (Task 1).
- Produces:
  - `MAX_GOSTEI = 10`, `MAX_NAO_GOSTEI = 20` e `TAMANHO_LOTE = 5`.
  - `pontuarCandidatos({ gostei: FilmeMarcado[], naoGostei: FilmeMarcado[], recomendacoes: { [id]: Filme[] } }): Array<{ filme, pontos, origemId }>`. O `gostei` já vem do mais recente para o mais antigo. A pontuação é +1 por 👍 que recomenda e −1 por 👎 que recomenda. Ficam fora os candidatos com `pontos <= 0` e os ids já marcados. O `origemId` é o primeiro 👍 da lista `gostei` que recomenda o filme.
  - `agruparSugestoes(candidatos, gostei: FilmeMarcado[], provedores: { [id]: object|null }): Array<{ origem: FilmeMarcado, filmes: Array<Filme & { pontos, servicos }> }>`. Mantém só quem `estaEmStreaming`, agrupa por `origemId` na ordem de `gostei`, ordena por `pontos` e depois por `popularity` (as duas do maior para o menor) e descarta grupos vazios.
  - `montarSugestoes(meusFilmes: FilmeMarcado[], fontes = { obterRecomendacoes, obterOndeAssistir }): Promise<grupos>`. Ordena por `data` (mais recente primeiro), corta em `MAX_GOSTEI`/`MAX_NAO_GOSTEI`, busca as recomendações em lotes, chama `pontuarCandidatos`, busca onde assistir dos candidatos em lotes e devolve `agruparSugestoes(...)`.

- [ ] **Step 1: Escrever os testes que devem falhar.** Use filmes falsos como `{id, title, popularity}`.
  - `soma e subtrai pontos`: 👍 A e 👍 B recomendam o X, e 👎 C recomenda o X. O X fica com `pontos === 1`.
  - `remove pontuação zero`: 👍 A e 👎 C recomendam o Y. O Y não aparece.
  - `remove filmes já marcados`: 👍 A recomenda o B, que também está marcado. O B não aparece.
  - `um grupo só por filme` (Review Focus 5): com `gostei = [B (mais recente), A]`, ambos recomendando o X, aparece um único item com `origemId === B.id`.
  - `agrupa só o que está em streaming`: com `provedores = { X: {flatrate: [...]}, Z: {rent: [...]} }`, o X fica e o Z sai. Um grupo sem nenhum filme é descartado.
  - `ordena por pontos e depois popularidade`: dentro do grupo, `[pontos 2, pop 1]` vem antes de `[pontos 1, pop 99]`, que vem antes de `[pontos 1, pop 5]`.
  - `montarSugestoes respeita os limites`: com 12 👍 e fontes falsas, `obterRecomendacoes` é chamada 10 vezes para os 👍, e os 10 escolhidos são os de `data` mais recente.
- [ ] **Step 2:** Rodar `node testes/rodar.js`. Esperado: os testes de sugestões falham.
- [ ] **Step 3:** Implementar `js/sugestoes.js` conforme as Interfaces.
- [ ] **Step 4:** Rodar `node testes/rodar.js`. Esperado: todos `✔`.
- [ ] **Step 5:** Commit com `git commit -m "Adiciona lógica de sugestões"`.

### Task 4: Aba Catálogo e janela de detalhe

**Files:**
- Modify: `js/telas.js`, `js/app.js` e `estilo.css`

**Interfaces:**
- Consumes: as funções de API da Task 2 e `marcarFilme`, `desmarcarFilme` e `avaliacaoDe` da Task 1.
- Produces:
  - `criarCartaoFilme(filme: {id, title, poster_path, release_date}): HTMLElement`. É clicável e chama `abrirDetalhe(filme.id)`. Sem pôster, mostra um quadro com o título. Tem um espaço `.servicos`, preenchido depois por `obterOndeAssistir` em lotes. Sem streaming, mostra "Fora do streaming no Brasil".
  - `abrirDetalhe(id: number): Promise<void>`. Mostra pôster, título, ano, gêneros, duração, nota (`vote_average` com 1 casa, vírgula decimal), sinopse, "Onde assistir" e os botões 👍 Assisti e gostei / 👎 Assisti e não gostei. O botão ativo fica destacado, e clicar nele de novo desmarca. Depois de cada mudança, dispara `document.dispatchEvent(new Event('meusFilmesMudou'))`.
  - `mostrarErro(container: HTMLElement, erro: ErroTmdb, tentarDeNovo: () => void)`. Para `semChave`/`chaveInvalida`, mostra: "Chave do TMDB não configurada ou inválida. Siga o LEIA-ME.md para configurar." Para os outros tipos, mostra: "Não foi possível carregar. Verifique sua internet." com o botão "Tentar de novo".
  - `iniciarCatalogo(): Promise<void>`. Preenche os selects (serviço com "Todos os serviços" + `obterServicos()`, gênero com "Todos os gêneros" + `obterGeneros()`) e lista `descobrirFilmes`, com o botão "Carregar mais" enquanto `pagina < totalPaginas`.
    - Busca com espera de 400 ms após a última tecla.
    - Com texto na busca, usa `buscarFilmes`, desativa os dois selects e mostra a nota "Filtros valem só sem busca".
    - Com a busca vazia, volta ao `descobrirFilmes` e reativa os filtros.

- [ ] **Step 1:** Implementar as funções acima. O `app.js` chama `iniciarCatalogo()` ao abrir a aba Catálogo pela primeira vez.
- [ ] **Step 2:** Rodar `node testes/rodar.js`. Esperado: todos `✔` (nada quebrou).
- [ ] **Step 3: Verificação manual** (com o `config.js` real):
  - A grade de populares aparece com pôsteres e etiquetas de serviço.
  - O filtro "Netflix" troca a lista, e um gênero também.
  - "Carregar mais" acrescenta filmes.
  - Buscar "Titanic" desativa os filtros e mostra a nota.
  - Um filme fora de streaming mostra o aviso.
  - O detalhe abre; marcar 👍 destaca o botão, e clicar de novo desmarca.
  - Com `config.js` renomeado temporariamente, aparece a mensagem de chave, e não a tela branca.
- [ ] **Step 4:** Commit com `git commit -m "Adiciona aba Catálogo e detalhe do filme"`.

### Task 5: Aba Meus filmes, exportar e importar

**Files:**
- Modify: `js/telas.js`, `js/app.js` e `index.html`

**Interfaces:**
- Consumes: `lerMeusFilmes`, `marcarFilme`, `desmarcarFilme`, `listaEhValida`, `juntarListas`, `salvarMeusFilmes`, `textoParaExportar` (Task 1) e `criarCartaoFilme` e `abrirDetalhe` (Task 4).
- Produces: `renderizarMeusFilmes(): void`. Mostra duas seções, "👍 Gostei (n)" e "👎 Não gostei (n)". Cada cartão tem os botões "Trocar" e "Remover". Lista vazia mostra: "Nenhum filme marcado ainda."
  - **Exportar minha lista:** baixa `meus-filmes.json` via `Blob` + `<a download>`.
  - **Importar lista:** `<input type="file" accept=".json">`, que lê o arquivo com `FileReader`.
    - JSON inválido ou `!listaEhValida` → "Arquivo inválido. Sua lista não foi alterada."
    - Senão: `salvarMeusFilmes(juntarListas(atual, importada))` e a mensagem "Lista importada: n filmes no total."
  - Atualiza a tela ao receber o evento `meusFilmesMudou`.

- [ ] **Step 1:** Implementar as funções acima.
- [ ] **Step 2:** Rodar `node testes/rodar.js`. Esperado: todos `✔`.
- [ ] **Step 3: Verificação manual:**
  - Os filmes marcados no Catálogo aparecem na seção certa; "Trocar" e "Remover" funcionam.
  - Exportar baixa o arquivo.
  - Limpar o `localStorage` (DevTools) e importar o arquivo restaura a lista.
  - Importar um `.json` qualquer (`{}`) mostra o aviso e mantém a lista.
- [ ] **Step 4:** Commit com `git commit -m "Adiciona aba Meus filmes com exportar e importar"`.

### Task 6: Aba Sugestões

**Files:**
- Modify: `js/telas.js` e `js/app.js`

**Interfaces:**
- Consumes: `montarSugestoes` (Task 3), `lerMeusFilmes` (Task 1), `criarCartaoFilme`, `mostrarErro` e `mostrarAba` (Task 4 / Task 0).
- Produces: `renderizarSugestoes(): Promise<void>`.
  - Sem nenhum 👍, mostra: "Marque filmes que você já viu no Catálogo para receber sugestões." com o botão "Ir para o Catálogo" (`mostrarAba('catalogo')`).
  - Senão, mostra "Carregando sugestões…" e, para cada grupo, o título "Porque você gostou de *{origem.titulo}*" e uma fileira horizontal de cartões, com as etiquetas de `servicos`.
  - Se nada passar pelos filtros, mostra: "Nenhuma sugestão disponível em streaming agora. Marque mais filmes!"
  - Em caso de erro, usa `mostrarErro(..., renderizarSugestoes)`.
  - Recalcula ao abrir a aba se houve um `meusFilmesMudou` desde o último cálculo.

- [ ] **Step 1:** Implementar as funções acima.
- [ ] **Step 2:** Rodar `node testes/rodar.js`. Esperado: todos `✔`.
- [ ] **Step 3: Verificação manual:**
  - Sem marcações, aparece a mensagem com o botão, e o botão leva ao Catálogo.
  - Com 2 filmes 👍, aparecem 2 grupos com etiquetas de serviço, e nenhum filme marcado aparece.
  - Marcar 👎 num filme sugerido e voltar à aba faz ele sumir.
  - Com a internet desligada e o cache limpo, aparece a mensagem com "Tentar de novo".
- [ ] **Step 4:** Commit com `git commit -m "Adiciona aba Sugestões"`.
