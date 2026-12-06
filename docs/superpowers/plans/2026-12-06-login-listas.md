# Login, "Quero assistir", "Assistido" e Favoritos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Login com e-mail e senha pelo Supabase. Com ele, cada pessoa guarda na nuvem seus filmes "Quero assistir", "Assistido" (👍/👎) e favoritos (❤️), com duas abas vermelhas novas no topo.

**Architecture:** As regras das listas são funções puras em `js/listas.js`, testadas no terminal. `js/conta.js` cuida do cliente Supabase e do login. `js/minha-lista.js` guarda a lista da pessoa na memória, carrega do Supabase ao entrar e grava cada mudança. As telas leem só da memória e se redesenham com os eventos `meusFilmesMudou` e `estadoDaListaMudou`. O `localStorage` deixa de guardar a lista e fica só com o filtro "Só nota 8+" e a sessão do Supabase.

**Tech Stack:** HTML + CSS + JavaScript puro, sem build. `@supabase/supabase-js` v2 pela CDN (UMD, variável global `supabase`). Supabase Auth e Postgres com RLS. API do TMDB. Testes com `testes/mini-teste.js` (`node testes/rodar.js` e `testes.html`).

**Spec:** `docs/superpowers/specs/2026-12-06-login-listas-design.md`

## Global Constraints

- Sem npm, sem build, sem `type="module"`. Scripts comuns carregados em ordem no `index.html`.
- Estilo do código: `function` (não arrow) no código do app, nomes e comentários em português, iniciante precisa conseguir ler.
- `config.js` / `config.exemplo.js`: `const CONFIG = { TMDB_CHAVE: '...', SUPABASE_URL: '...', SUPABASE_CHAVE: '...' };`. `SUPABASE_CHAVE` é a chave **anon/publishable**. A chave `service_role` nunca entra no repositório.
- Biblioteca: `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.<versão fixa>/dist/umd/supabase.js` (fixar uma versão 2.x que exista; nunca `latest`).
- Tabela `public.filmes_usuario`, chave primária `(user_id, filme_id)`, RLS ligado (SQL exato na Task 2).
- Formato de um item na memória (usado por todas as telas):
  `{ id: number, titulo: string, poster: string|null, ano: string, status: 'quero'|'assistido', avaliacao: 'gostei'|'naoGostei'|null, favorito: boolean, data: string (ISO) }`
- Um filme está em um estado só: nenhum (sem linha), `quero` ou `assistido`. `favorito` só pode ser `true` com `status = 'assistido'`. `avaliacao` é obrigatória em `assistido` e nula em `quero`.
- Abas (`data-aba`): `sugestoes`, `catalogo`, `quero`, `assistido`, nesta ordem. "Quero assistir" e "Assistido" usam `--vermelho` (`#e50914`). Sugestões continua sendo a aba inicial.
- Textos exatos:
  - abas: `Quero assistir`, `Assistido`
  - topo: `Entrar` / `<e-mail>` + `Sair`
  - janela de login: botões `Entrar` e `Criar conta`. Ao abrir por um botão de salvar: `Entre para salvar seus filmes`
  - depois de criar conta: `Enviamos um link para seu e-mail. Clique nele e depois entre aqui.`
  - erros: `A senha precisa ter pelo menos 6 caracteres.` · `E-mail ou senha errados.` · `Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada.` · `Sem internet. Tente de novo.` · `Não foi possível entrar. Tente de novo.` (qualquer outro)
  - login sem configuração: `Login não configurado. Siga o LEIA-ME.md.`
  - abas sem login: `Entre para ver sua lista` + botão `Entrar`
  - Sugestões sem login: título `Suas sugestões aparecem aqui`, texto `Entre para receber sugestões a partir dos filmes que você assistiu.`, botão `Entrar`
  - carregando: `Carregando sua lista…`
  - erro ao carregar: `Não foi possível carregar sua lista. Verifique sua internet.` + botão `Tentar de novo`
  - erro ao gravar: `Não foi possível salvar. Verifique sua internet.`
  - botões do detalhe: `+ Quero assistir`, `👍 Assisti e gostei`, `👎 Assisti e não gostei`, `❤️` (com `aria-label="Favorito"`)
  - seções da aba Assistido: `❤️ Favoritos`, `👍 Gostei`, `👎 Não gostei`
- O filtro "Só nota 8+" continua no `localStorage` (`filtroNota8`) e não muda.
- A vitrine "Em alta" continua mostrando todos os filmes, inclusive os marcados.

## Review Focus

1. **Supabase não configurado ou CDN fora do ar** (`CONFIG.SUPABASE_URL` vazio ou com o texto do exemplo, ou `typeof supabase === 'undefined'`): o app abre normalmente sem login, e Catálogo, vitrine e detalhe funcionam. `Entrar` mostra `Login não configurado. Siga o LEIA-ME.md.` (teste na Task 2).
2. **O Supabase avisa `SIGNED_IN` de novo ao renovar o token ou ao voltar para a aba:** a lista não recarrega nem pisca "Carregando". `contaMudou` só dispara quando o **id** do usuário muda (teste na Task 2).
3. **Sair e entrar com outra conta no mesmo navegador:** a lista da conta anterior não aparece nem por um instante, e uma resposta atrasada do carregamento anterior é descartada (contador `numeroDoCarregamento`, verificação manual na Task 4).
4. **Duplo clique rápido em 👍 ou ❤️:** os botões ficam desativados enquanto a gravação não termina, e a ação parte sempre do item já confirmado. Isso evita marcar e desmarcar sem querer (verificação manual na Task 4).
5. **Importar o `meus-filmes.json` antigo, ou um arquivo com o mesmo id repetido:** o formato antigo vira `assistido` com `favorito: false`, e um id repetido fica uma vez só, com a `data` mais recente (testes na Task 1).

---

### Task 1: Regras puras das listas (`js/listas.js`)

**Files:**
- Create: `js/listas.js`
- Create: `testes/listas.teste.js`
- Modify: `js/armazenamento.js` (remover `listaEhValida`, `juntarListas` e `textoParaExportar`, que vão para `listas.js`)
- Modify: `testes/armazenamento.teste.js` (remover os testes dessas três funções)
- Modify: `testes/rodar.js` (carregar `listas.js` depois de `armazenamento.js`)
- Modify: `testes.html` e `index.html` (incluir `js/listas.js` depois de `js/armazenamento.js` e, no `testes.html`, `testes/listas.teste.js`)

**Interfaces:**
- Produces (todas puras, sem rede e sem DOM):
  - `aplicarAcao(item: Item|null, acao: 'quero'|'gostei'|'naoGostei'|'favorito', filme: {id, titulo, poster, ano}, agora?: string) -> Item|null`. `null` significa "apagar a linha".
  - `itemDaLinha(linha) -> Item` (colunas `filme_id`, `titulo`, `poster`, `ano`, `status`, `avaliacao`, `favorito`, `data`)
  - `linhaDoItem(item: Item, userId: string) -> linha`
  - `listaEhValida(dados) -> boolean`: aceita o formato novo **e** o antigo (`avaliacao` sem `status`)
  - `normalizarImportada(dados) -> Item[]`: o antigo vira `{status:'assistido', favorito:false}`; ids repetidos ficam uma vez só, com a `data` mais recente
  - `juntarListas(atual: Item[], importada: Item[]) -> Item[]` (mesma regra de hoje: vence a `data` mais recente)
  - `textoParaExportar(lista: Item[]) -> string`
  - `separarAssistidos(lista) -> { favoritos: Item[], gostei: Item[], naoGostei: Item[] }`: favoritos fora de gostei/naoGostei; cada grupo ordenado do mais recente para o mais antigo
  - `filmesQuero(lista) -> Item[]` (mais recente primeiro)

- [ ] **Step 1: Escrever os testes que falham em `testes/listas.teste.js`**

```js
var filmeA = { id: 1, titulo: 'A', poster: null, ano: '2020' };
var T1 = '2026-01-01T00:00:00Z', T2 = '2026-02-01T00:00:00Z';

teste('aplicarAcao: quero em filme sem marca', () => {
  igual(aplicarAcao(null, 'quero', filmeA, T1),
    { id: 1, titulo: 'A', poster: null, ano: '2020', status: 'quero', avaliacao: null, favorito: false, data: T1 });
});
teste('aplicarAcao: quero de novo desmarca', () => {
  igual(aplicarAcao(aplicarAcao(null, 'quero', filmeA, T1), 'quero', filmeA, T2), null);
});
teste('aplicarAcao: gostei tira de quero', () => {
  var r = aplicarAcao(aplicarAcao(null, 'quero', filmeA, T1), 'gostei', filmeA, T2);
  igual([r.status, r.avaliacao, r.favorito, r.data], ['assistido', 'gostei', false, T2]);
});
teste('aplicarAcao: clicar no 👍 ativo desmarca', () => {
  igual(aplicarAcao(aplicarAcao(null, 'gostei', filmeA, T1), 'gostei', filmeA, T2), null);
});
teste('aplicarAcao: trocar 👍 por 👎 mantém o favorito', () => {
  var fav = aplicarAcao(aplicarAcao(null, 'gostei', filmeA, T1), 'favorito', filmeA, T1);
  var r = aplicarAcao(fav, 'naoGostei', filmeA, T2);
  igual([r.avaliacao, r.favorito], ['naoGostei', true]);
});
teste('aplicarAcao: quero em assistido perde o favorito', () => {
  var fav = aplicarAcao(aplicarAcao(null, 'gostei', filmeA, T1), 'favorito', filmeA, T1);
  var r = aplicarAcao(fav, 'quero', filmeA, T2);
  igual([r.status, r.avaliacao, r.favorito], ['quero', null, false]);
});
teste('aplicarAcao: favorito liga e desliga', () => {
  var g = aplicarAcao(null, 'gostei', filmeA, T1);
  igual(aplicarAcao(g, 'favorito', filmeA, T2).favorito, true);
  igual(aplicarAcao(aplicarAcao(g, 'favorito', filmeA, T2), 'favorito', filmeA, T2).favorito, false);
});
teste('aplicarAcao: favorito sem assistir não muda nada', () => {
  igual(aplicarAcao(null, 'favorito', filmeA, T1), null);
  var q = aplicarAcao(null, 'quero', filmeA, T1);
  igual(aplicarAcao(q, 'favorito', filmeA, T2), q);
});
teste('itemDaLinha e linhaDoItem fazem ida e volta', () => {
  var item = aplicarAcao(null, 'gostei', filmeA, T1);
  var linha = linhaDoItem(item, 'u1');
  igual([linha.user_id, linha.filme_id, linha.status], ['u1', 1, 'assistido']);
  igual(itemDaLinha(linha), item);
});
teste('listaEhValida aceita o formato novo e o antigo', () => {
  igual(listaEhValida([aplicarAcao(null, 'quero', filmeA, T1)]), true);
  igual(listaEhValida([{ id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'gostei', data: T1 }]), true);
  igual(listaEhValida({}), false);
  igual(listaEhValida([{ id: '1' }]), false);
  igual(listaEhValida([Object.assign(aplicarAcao(null, 'quero', filmeA, T1), { favorito: true })]), false);
  igual(listaEhValida([Object.assign(aplicarAcao(null, 'gostei', filmeA, T1), { avaliacao: null })]), false);
});
teste('normalizarImportada converte o antigo e tira ids repetidos', () => {
  var antigo = { id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'naoGostei', data: T1 };
  var novo = aplicarAcao(null, 'quero', filmeA, T2);
  var r = normalizarImportada([antigo, novo]);
  igual(r.length, 1);
  igual(r[0].status, 'quero');
  igual(normalizarImportada([antigo])[0],
    { id: 1, titulo: 'A', poster: null, ano: '2020', status: 'assistido', avaliacao: 'naoGostei', favorito: false, data: T1 });
});
teste('juntarListas: a mais recente vence', () => {
  var velho = aplicarAcao(null, 'quero', filmeA, T1);
  var novo = aplicarAcao(null, 'gostei', filmeA, T2);
  igual(juntarListas([velho], [novo]), [novo]);
  igual(juntarListas([novo], [velho]), [novo]);
});
teste('separarAssistidos e filmesQuero', () => {
  var g = aplicarAcao(null, 'gostei', { id: 1, titulo: 'A', poster: null, ano: '' }, T1);
  var filmeB = { id: 2, titulo: 'B', poster: null, ano: '' };
  var f = aplicarAcao(aplicarAcao(null, 'gostei', filmeB, T2), 'favorito', filmeB, T2);
  var n = aplicarAcao(null, 'naoGostei', { id: 3, titulo: 'C', poster: null, ano: '' }, T1);
  var q = aplicarAcao(null, 'quero', { id: 4, titulo: 'D', poster: null, ano: '' }, T1);
  var s = separarAssistidos([g, f, n, q]);
  igual([s.favoritos.length, s.gostei.length, s.naoGostei.length], [1, 1, 1]);
  igual(s.favoritos[0].id, 2);
  igual(filmesQuero([g, q]).map(function (x) { return x.id; }), [4]);
});
teste('textoParaExportar', () => {
  var item = aplicarAcao(null, 'quero', filmeA, T1);
  igual(JSON.parse(textoParaExportar([item])), [item]);
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/rodar.js`
Expected: os testes novos falham com `aplicarAcao is not defined` (ou similar).

- [ ] **Step 3: Implementar `js/listas.js` com as funções do bloco Interfaces, tirar as três funções antigas de `armazenamento.js` e os testes delas de `armazenamento.teste.js`, e incluir `js/listas.js` em `rodar.js`, `testes.html` e `index.html`**

Em `aplicarAcao`, `agora` tem padrão `new Date().toISOString()`. Ao mudar `status` ou `avaliacao`, ela grava `data = agora`, e com `favorito` também. Ela não modifica o `item` recebido: devolve um objeto novo. O título, o pôster e o ano vêm de `filme`.

- [ ] **Step 4: Rodar e ver passar**

Run: `node testes/rodar.js`
Expected: `Todos os testes passaram.` Abra também o `testes.html` e confira a mesma frase.

- [ ] **Step 5: Conferir que o app atual ainda funciona**

Abra o `index.html`. Na aba Meus filmes, Exportar e Importar continuam funcionando, agora usando as funções de `listas.js`.

- [ ] **Step 6: Commit**

```bash
git add js/listas.js js/armazenamento.js testes/listas.teste.js testes/armazenamento.teste.js testes/rodar.js testes.html index.html
git commit -m "Cria as regras puras das listas Quero assistir, Assistido e Favoritos"
```

---

### Task 2: Supabase e conta (`js/conta.js`)

**Files:**
- Create: `supabase/criar-tabela.sql`
- Create: `js/conta.js`
- Create: `testes/conta.teste.js`
- Modify: `config.exemplo.js`, `LEIA-ME.md`
- Modify: `index.html` (script da CDN antes de `config.js`; `js/conta.js` depois de `js/listas.js`)
- Modify: `testes/rodar.js` e `testes.html` (carregar `js/conta.js` sem a biblioteca: deve funcionar com `loginDisponivel() === false`)

**Interfaces:**
- Consumes: `CONFIG.SUPABASE_URL`, `CONFIG.SUPABASE_CHAVE`, global `supabase` (pode não existir)
- Produces:
  - `clienteSupabase`: o cliente, ou `null` se não houver configuração ou biblioteca
  - `loginDisponivel() -> boolean`
  - `usuarioAtual() -> { id, email } | null`
  - `entrar(email, senha) -> Promise<void>`, `criarConta(email, senha) -> Promise<void>`, `sair() -> Promise<void>` (falham com o erro do Supabase)
  - `mensagemDeErroDaConta(erro) -> string` (pura)
  - `trocarUsuario(sessao) -> boolean` (pura em relação à rede): atualiza o usuário atual a partir da sessão do Supabase (ou `null`) e devolve `true` **só se o id mudou**
  - evento `contaMudou` no `document`, disparado quando `trocarUsuario` devolve `true`

- [ ] **Step 1: Criar `supabase/criar-tabela.sql`** (comentado em português, linha a linha):

```sql
create table public.filmes_usuario (
  user_id   uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  filme_id  integer     not null,
  titulo    text        not null,
  poster    text,
  ano       text        not null default '',
  status    text        not null check (status in ('quero', 'assistido')),
  avaliacao text        check (avaliacao in ('gostei', 'naoGostei')),
  favorito  boolean     not null default false,
  data      timestamptz not null default now(),
  primary key (user_id, filme_id),
  check (
    (status = 'assistido' and avaliacao is not null) or
    (status = 'quero' and avaliacao is null and favorito = false)
  )
);

alter table public.filmes_usuario enable row level security;
grant select, insert, update, delete on public.filmes_usuario to authenticated;

create policy "ver os meus filmes" on public.filmes_usuario
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "adicionar os meus filmes" on public.filmes_usuario
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "mudar os meus filmes" on public.filmes_usuario
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "apagar os meus filmes" on public.filmes_usuario
  for delete to authenticated using ((select auth.uid()) = user_id);
```

- [ ] **Step 2: Passo do usuário (manual, guiado)**

Escreva no `LEIA-ME.md` uma seção **"Login (Supabase)"** com os quatro passos do spec: criar o projeto, rodar o SQL, pôr o endereço do GitHub Pages (`https://rovigattidenis-code.github.io/catalogo-filmes/`; confirme no repositório em Settings → Pages) em **Authentication → URL Configuration → Site URL** e copiar a Project URL e a chave anon/publishable para o `config.js`. Atualize o `config.exemplo.js` com `SUPABASE_URL: 'COLE_A_URL_DO_PROJETO'` e `SUPABASE_CHAVE: 'COLE_A_CHAVE_ANON'`. Peça ao usuário para seguir esses passos e preencher o `config.js` dele antes da Task 3.

- [ ] **Step 3: Escrever os testes que falham em `testes/conta.teste.js`**

```js
teste('sem biblioteca, o login fica indisponível', () => {
  igual(loginDisponivel(), false);
  igual(usuarioAtual(), null);
});
teste('mensagemDeErroDaConta traduz os erros comuns', () => {
  igual(mensagemDeErroDaConta({ code: 'weak_password' }), 'A senha precisa ter pelo menos 6 caracteres.');
  igual(mensagemDeErroDaConta({ code: 'invalid_credentials' }), 'E-mail ou senha errados.');
  igual(mensagemDeErroDaConta({ code: 'email_not_confirmed' }), 'Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada.');
  igual(mensagemDeErroDaConta({ name: 'AuthRetryableFetchError' }), 'Sem internet. Tente de novo.');
  igual(mensagemDeErroDaConta(new TypeError('Failed to fetch')), 'Sem internet. Tente de novo.');
  igual(mensagemDeErroDaConta({ code: 'outra_coisa' }), 'Não foi possível entrar. Tente de novo.');
});
teste('trocarUsuario só avisa quando o id muda', () => {
  var sessao = { user: { id: 'u1', email: 'a@b.com' } };
  igual(trocarUsuario(sessao), true);
  igual(trocarUsuario(sessao), false);            // token renovado: mesmo usuário
  igual(usuarioAtual(), { id: 'u1', email: 'a@b.com' });
  igual(trocarUsuario(null), true);               // saiu
  igual(usuarioAtual(), null);
  igual(trocarUsuario(null), false);
});
```

- [ ] **Step 4: Rodar e ver falhar**

Run: `node testes/rodar.js`
Expected: falha com `loginDisponivel is not defined`.

- [ ] **Step 5: Implementar `js/conta.js`**

Crie o cliente com `supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_CHAVE)` só se `typeof supabase !== 'undefined'`, `typeof CONFIG !== 'undefined'` e a URL começar com `https://`. Caso contrário, `clienteSupabase = null`. Com o cliente, registre `clienteSupabase.auth.onAuthStateChange(function (evento, sessao) { if (trocarUsuario(sessao)) document.dispatchEvent(new Event('contaMudou')); })`. Esse callback também recebe a sessão salva ao abrir o site (`INITIAL_SESSION`) e a sessão vinda do link de confirmação do e-mail. Use `signInWithPassword`, `signUp` e `signOut`, e lance o `error` quando vier preenchido. `mensagemDeErroDaConta` olha primeiro `erro.code`; erro de rede é `name === 'AuthRetryableFetchError'` ou `TypeError`.

- [ ] **Step 6: Rodar e ver passar**

Run: `node testes/rodar.js` e abrir o `testes.html`
Expected: `Todos os testes passaram.` nos dois.

- [ ] **Step 7: Commit**

```bash
git add supabase/criar-tabela.sql js/conta.js testes/conta.teste.js config.exemplo.js LEIA-ME.md index.html testes/rodar.js testes.html
git commit -m "Liga o Supabase: tabela com RLS e funções de entrar, criar conta e sair"
```

---

### Task 3: Janela de login e área da conta no topo

**Files:**
- Create: `js/tela-login.js`
- Modify: `index.html` (`<div id="conta"></div>` no `header`, depois do `nav`; `<dialog id="login"></dialog>`; `js/tela-login.js` depois de `js/telas.js`)
- Modify: `estilo.css` (janela de login e área da conta, no estilo da janela de detalhe)

**Interfaces:**
- Consumes: `loginDisponivel`, `usuarioAtual`, `entrar`, `criarConta`, `sair`, `mensagemDeErroDaConta`, evento `contaMudou`
- Produces: `abrirLogin(aviso?: string)`: abre a janela, mostrando `aviso` em cima (ex.: `Entre para salvar seus filmes`); `desenharConta()`: redesenha `#conta`

- [ ] **Step 1: Implementar `abrirLogin` e `desenharConta` em `js/tela-login.js`**

A janela tem um `<form>` com e-mail (`type="email"`, `required`, `autocomplete="email"`) e senha (`type="password"`, `required`, `autocomplete="current-password"`), os botões `Entrar` (submit) e `Criar conta`, uma linha de mensagem e o botão ✕. Enquanto espera o Supabase, os dois botões ficam desativados. Depois de `entrar` dar certo, a janela fecha. Depois de `criarConta`, a janela mostra o texto de confirmação de e-mail. Nos erros, mostra `mensagemDeErroDaConta(erro)`. Se `!loginDisponivel()`, a janela mostra só `Login não configurado. Siga o LEIA-ME.md.`. `desenharConta` mostra o botão `Entrar` ou o e-mail mais o botão `Sair`, e é chamada no início e em cada `contaMudou`.

- [ ] **Step 2: Verificar à mão (com o `config.js` preenchido)**

1. Abra o `index.html`. No topo aparece `Entrar`.
2. Crie uma conta com uma senha de 3 letras: aparece `A senha precisa ter pelo menos 6 caracteres.`
3. Crie uma conta válida: aparece a mensagem do link. Ao tentar entrar antes de confirmar, aparece a mensagem de confirmar o e-mail.
4. Confirme pelo link do e-mail, que abre o site publicado, e entre. O topo mostra o e-mail e `Sair`. Recarregue a página: você continua logado.
5. Clique em `Sair`: o topo volta a mostrar `Entrar`.
6. Troque a `SUPABASE_URL` do `config.js` por `''` e recarregue: o app abre normalmente, e `Entrar` mostra `Login não configurado. Siga o LEIA-ME.md.` Depois volte a URL ao valor certo.

- [ ] **Step 3: Rodar os testes**

Run: `node testes/rodar.js`
Expected: `Todos os testes passaram.`

- [ ] **Step 4: Commit**

```bash
git add js/tela-login.js index.html estilo.css
git commit -m "Adiciona a janela de login e o botão Entrar/Sair no topo"
```

---

### Task 4: Lista na nuvem, botões do detalhe e aba Assistido

**Files:**
- Create: `js/minha-lista.js` (depois de `js/conta.js` no `index.html`)
- Modify: `js/armazenamento.js` (remover `CHAVE_MEUS_FILMES`, `lerMeusFilmes`, `salvouMeusFilmes`, `salvarMeusFilmes`, `avisarSeNaoSalvou`, `marcarFilme`, `desmarcarFilme` e `avaliacaoDe`. Ficam o filtro de nota e a nova `lerListaAntiga()`, que lê a chave `meusFilmes` sem apagá-la e devolve `[]` se ela estiver quebrada)
- Modify: `testes/armazenamento.teste.js` (tirar os testes das funções removidas e testar `lerListaAntiga`: vazia, quebrada e com um item)
- Modify: `js/telas.js` (`criarBotoesDeAvaliacao` vira `criarBotoesDaLista`; nova `mostrarErroDaLista(container)`)
- Rename: `js/tela-meus-filmes.js` → `js/tela-assistido.js`; `index.html`: a seção `aba-meus` vira `aba-assistido`, e o botão da aba vira `data-aba="assistido"` com o texto `Assistido`
- Modify: `js/tela-sugestoes.js`, `js/app.js` (nomes novos)

**Interfaces:**
- Consumes: `aplicarAcao`, `itemDaLinha`, `linhaDoItem`, `separarAssistidos`, `listaEhValida`, `normalizarImportada`, `juntarListas`, `textoParaExportar` (Task 1); `clienteSupabase`, `usuarioAtual`, `contaMudou` (Task 2); `abrirLogin` (Task 3)
- Produces:
  - `minhaLista = { estado: 'semLogin'|'carregando'|'pronta'|'erro', itens: Item[], gravando: boolean }`
  - `lerMeusFilmes() -> Item[]` (o mesmo nome de hoje, para `montarSugestoes` continuar igual: os itens `quero` têm `avaliacao: null`, então entram só em `idsMarcados`, ou seja, saem dos grupos sem entrar na pontuação)
  - `itemDe(id) -> Item|null`
  - `carregarMinhaLista() -> Promise<void>`: contador `numeroDoCarregamento` descarta respostas atrasadas
  - `mudarFilme(filme, acao) -> Promise<boolean>`
  - `importarItens(itens: Item[]) -> Promise<boolean>`: um `upsert` de todos
  - eventos: `meusFilmesMudou` (itens mudaram) e `estadoDaListaMudou` (estado mudou)
  - `mostrarErroDaLista(container)`: texto do erro de carregar + `Tentar de novo` chamando `carregarMinhaLista`

- [ ] **Step 1: Atualizar `testes/armazenamento.teste.js` para `lerListaAntiga` e rodar até falhar**

```js
teste('lerListaAntiga', () => {
  localStorage.clear();
  igual(lerListaAntiga(), []);
  localStorage.setItem('meusFilmes', '{quebrado');
  igual(lerListaAntiga(), []);
  var antigo = { id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'gostei', data: '2026-01-01T00:00:00Z' };
  localStorage.setItem('meusFilmes', JSON.stringify([antigo]));
  igual(lerListaAntiga(), [antigo]);
  igual(localStorage.getItem('meusFilmes') !== null, true); // não apaga
});
```

Run: `node testes/rodar.js`. Expected: falha com `lerListaAntiga is not defined`.

- [ ] **Step 2: Fazer a limpeza em `js/armazenamento.js` e criar `lerListaAntiga`. Rodar `node testes/rodar.js` até passar**

- [ ] **Step 3: Implementar `js/minha-lista.js`**

Em `contaMudou`: se houver usuário, chama `carregarMinhaLista()`. Se não houver, faz `itens = []` e `estado = 'semLogin'`, e dispara os dois eventos. `carregarMinhaLista` começa com `itens = []` e `estado = 'carregando'`, dispara `estadoDaListaMudou` e faz `select('*')` em `filmes_usuario`. No sucesso, preenche `itens` com `itemDaLinha` e muda para `pronta`; na falha, muda para `erro`. Uma resposta cujo número não é o último é ignorada, e uma resposta que chega depois de sair também.

`mudarFilme` só age se `estado === 'pronta'` e `!gravando`. Ela calcula `novo = aplicarAcao(itemDe(filme.id), acao, filme)`. Se `novo` for `null`, faz `delete().eq('filme_id', filme.id)`; se não, faz `upsert(linhaDoItem(novo, usuarioAtual().id))`. Só no sucesso atualiza `itens` e dispara `meusFilmesMudou`. Na falha, faz `alert('Não foi possível salvar. Verifique sua internet.')` e devolve `false`. Durante a chamada, `gravando = true` e dispara `estadoDaListaMudou`, para os botões se desativarem.

- [ ] **Step 4: Trocar os botões do detalhe em `js/telas.js` por `criarBotoesDaLista(filme)`**

São quatro botões com os textos exatos. Destaque: `+ Quero assistir` ativo se `status === 'quero'`, 👍/👎 ativos pela avaliação de um item assistido, ❤️ ativo se `favorito`. O ❤️ fica desativado se o filme não está assistido. Sem `usuarioAtual()`, qualquer clique chama `abrirLogin('Entre para salvar seus filmes')`. Com `estado !== 'pronta'` ou `gravando`, os botões ficam desativados. A caixa se redesenha em `meusFilmesMudou`, `estadoDaListaMudou` e `contaMudou`; ao fechar a janela, os ouvintes são removidos ou ignorados. O `onclose` do detalhe continua recalculando as Sugestões como hoje.

- [ ] **Step 5: Converter `js/tela-assistido.js`**

Seções `❤️ Favoritos`, `👍 Gostei` e `👎 Não gostei`, vindas de `separarAssistidos(lerMeusFilmes())`. Cartão: `Trocar` chama `mudarFilme(item, item.avaliacao === 'gostei' ? 'naoGostei' : 'gostei')`. `Remover` chama `mudarFilme(item, item.avaliacao)`, porque clicar de novo na avaliação ativa desmarca. O ❤️ chama `mudarFilme(item, 'favorito')`. Estados: `semLogin` mostra `Entre para ver sua lista` mais o botão `Entrar` (`abrirLogin()`); `carregando` mostra `Carregando sua lista…`; `erro` usa `mostrarErroDaLista`. **Importar**: lê o arquivo, confere com `listaEhValida`, chama `importarItens(juntarListas(lerMeusFilmes(), normalizarImportada(dados)))` e depois `carregarMinhaLista()`. Se der certo, mostra `Lista importada: N filmes no total.`; se der errado, mostra `Arquivo inválido. Sua lista não foi alterada.` ou o erro de salvar. **Exportar** baixa `textoParaExportar(lerMeusFilmes())`. Exportar e Importar só aparecem com `estado === 'pronta'`. Além disso, se `lerListaAntiga().length > 0`, aparece o botão `Baixar lista antiga deste navegador`, que baixa `meus-filmes-antigo.json` para a pessoa importar.

- [ ] **Step 6: Ajustar `js/tela-sugestoes.js` e `js/app.js`**

`renderizarSugestoes`: no estado `semLogin`, mostra o convite de login com os textos exatos (botão `Entrar` chama `abrirLogin()`); em `carregando`, mostra `Carregando sua lista…`; em `erro`, usa `mostrarErroDaLista`; em `pronta`, segue o fluxo de hoje. Em `estadoDaListaMudou` (exceto quando só `gravando` mudou), chama `renderizarSugestoes()`. Em `app.js`, troque `renderizarMeusFilmes` pelo nome novo da tela Assistido.

- [ ] **Step 7: Rodar os testes**

Run: `node testes/rodar.js` e abrir o `testes.html`
Expected: `Todos os testes passaram.`

- [ ] **Step 8: Verificar à mão**

1. Sem login: o Catálogo, a vitrine e o detalhe funcionam. Clicar em 👍 abre o login com `Entre para salvar seus filmes`. A aba Assistido mostra `Entre para ver sua lista`. Sugestões mostra a vitrine e o convite.
2. Entre: aparece `Carregando sua lista…` e depois a lista.
3. No detalhe, marque 👍 e depois ❤️. O filme aparece em `❤️ Favoritos` e não aparece em `👍 Gostei`. Clique em `+ Quero assistir`: ele sai de Assistido e o ❤️ fica desativado.
4. Duplo clique rápido em 👍: o filme fica marcado uma vez só, sem marcar e desmarcar.
5. Abra o site em outro navegador e entre na mesma conta: a mesma lista aparece.
6. Saia e entre com uma segunda conta: a lista da primeira não aparece nem por um instante.
7. Com o DevTools em "Offline", marque um filme: aparece `Não foi possível salvar. Verifique sua internet.` e nada muda. Recarregue ainda offline, logado: aparece o erro de carregar com `Tentar de novo`, nunca uma lista vazia.
8. Importe o `meus-filmes.json` antigo: os filmes entram como assistidos.
9. **Segurança:** no console do navegador, logado na conta 2, rode `clienteSupabase.from('filmes_usuario').select('*')`. Só aparecem linhas da conta 2. Rode também `clienteSupabase.from('filmes_usuario').insert({ user_id: '<id da conta 1>', filme_id: 1, titulo: 'x', status: 'quero' })`: o Supabase recusa.

- [ ] **Step 9: Commit**

```bash
git add -A js/ index.html testes/ testes.html
git commit -m "Guarda as listas no Supabase e troca Meus filmes pela aba Assistido"
```

---

### Task 5: Aba Quero assistir e abas vermelhas

**Files:**
- Create: `js/tela-quero.js` (depois de `js/tela-assistido.js` no `index.html`)
- Modify: `index.html` (o botão `data-aba="quero"` com o texto `Quero assistir` e a seção `aba-quero`, na ordem Sugestões, Catálogo, Quero assistir, Assistido)
- Modify: `js/telas.js` (comentário de `mostrarAba` com os nomes novos), `estilo.css` (classe `aba-vermelha`)

**Interfaces:**
- Consumes: `filmesQuero`, `lerMeusFilmes`, `minhaLista.estado`, `mudarFilme`, `mostrarErroDaLista`, `abrirLogin`, `criarCartaoFilme`
- Produces: `renderizarQuero()`

- [ ] **Step 1: Implementar `renderizarQuero()`**

Uma grade com `filmesQuero(lerMeusFilmes())`, em que cada cartão tem o botão `Remover` (`mudarFilme(item, 'quero')`, com `stopPropagation`, como hoje em Meus filmes). Os estados `semLogin`, `carregando` e `erro` são iguais aos da aba Assistido. Lista vazia: `Nenhum filme em Quero assistir ainda.`. A tela se redesenha em `meusFilmesMudou` e `estadoDaListaMudou`.

- [ ] **Step 2: Estilo das abas vermelhas**

Em `.botao-aba.aba-vermelha`, o texto fica em `var(--vermelho)` e, na aba ativa, também em vermelho, com a borda de baixo vermelha. O contraste precisa continuar legível sobre o fundo escuro e sobre o destaque.

- [ ] **Step 3: Verificar à mão**

As abas aparecem na ordem Sugestões, Catálogo, **Quero assistir**, **Assistido**, com as duas últimas em vermelho. Marque `+ Quero assistir` num filme: ele aparece na aba. Clique em `Remover`: ele sai. Um filme em Quero assistir não aparece nos grupos "Porque você gostou de…", mas pode aparecer na vitrine "Em alta". Em uma tela estreita (celular, pelo DevTools), as abas quebram de linha sem cobrir o `Entrar`.

- [ ] **Step 4: Rodar os testes e fazer commit**

Run: `node testes/rodar.js`. Expected: `Todos os testes passaram.`

```bash
git add js/tela-quero.js js/telas.js index.html estilo.css
git commit -m "Adiciona a aba Quero assistir e deixa as abas das listas em vermelho"
```
