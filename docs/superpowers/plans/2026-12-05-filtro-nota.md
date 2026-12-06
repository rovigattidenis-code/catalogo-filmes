# Filtro "Só nota 8+" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar à aba Sugestões um botão "Só nota 8+". Ligado, ele filtra o destaque, o Top 10 e os grupos de sugestões para mostrar só filmes com nota TMDB acima de 8 e pelo menos 200 votos.

**Architecture:** A escolha do usuário fica no localStorage (`armazenamento.js`). A regra da nota é uma função pura em `sugestoes.js`. `obterEmAlta` ganha um modo filtrado, que pede ao TMDB `vote_average.gte`/`vote_count.gte` e usa um cache próprio. As telas (`tela-vitrine.js`, `tela-sugestoes.js`) leem a escolha e se redesenham quando o evento `filtroNotaMudou` dispara.

**Tech Stack:** JavaScript puro no navegador (sem build), API do TMDB, testes com `testes/mini-teste.js` (`node testes/rodar.js` ou `testes.html`).

**Spec:** `docs/superpowers/specs/2026-12-05-filtro-nota-design.md`

## Global Constraints

- Regra: o filme passa se `vote_average > 8` **e** `vote_count >= 200`.
- Chave do localStorage da escolha: `filtroNota8`. Padrão: desligado.
- Cache do Top 10 filtrado: `emAlta:nota8`. O cache sem filtro continua sendo `emAlta`.
- Parâmetros do TMDB no modo filtrado: `vote_average.gte=8` e `vote_count.gte=200`.
- Textos exatos:
  - botão: `Só nota 8+`
  - título do Top 10 com o filtro: `Top 10 com nota 8+ no streaming hoje`
  - título do Top 10 sem o filtro: `Top 10 no streaming hoje` (como hoje)
  - aviso quando não sobra nenhum grupo: `Nenhuma sugestão com nota acima de 8 agora. Desligue o filtro para ver todas.`
- Siga o estilo do código: `function` em vez de arrow, comentários em português, nomes em português.
- O filtro vale só para a aba Sugestões e a vitrine. Catálogo e "Meus filmes" não mudam.

## Review Focus

1. **Filme sem `vote_count` ou sem `vote_average`** (dados incompletos ou cache antigo): não passa no filtro, sem erro.
2. **Valor do localStorage corrompido** (`"abc"`, `null`): o filtro começa desligado.
3. **Cliques rápidos no botão enquanto a vitrine carrega**: só o resultado do último clique aparece (use um contador, como `numeroDaBusca`).
4. **Erro de rede no modo filtrado**: a vitrine mostra `mostrarErro` com "Tentar de novo", e a nova tentativa respeita o filtro atual.
5. **Filtro ligado sem nenhum 👍 marcado**: o convite "Suas sugestões aparecem aqui" continua aparecendo, não o aviso de "nenhuma sugestão com nota".

---

### Task 1: Guardar a escolha do filtro

**Files:**
- Modify: `js/armazenamento.js` (adicionar no final)
- Test: `testes/armazenamento.teste.js` (adicionar no final)

**Interfaces:**
- Produces: `lerFiltroNota(): boolean`, `salvarFiltroNota(ligado: boolean): boolean` (true se salvou).

- [ ] **Step 1: Escrever os testes que falham**

```js
teste('filtro de nota começa desligado', function () {
  localStorage.removeItem('filtroNota8');
  igual(lerFiltroNota(), false);
});

teste('filtro de nota lembra ligado e desligado', function () {
  igual(salvarFiltroNota(true), true);
  igual(lerFiltroNota(), true);
  salvarFiltroNota(false);
  igual(lerFiltroNota(), false);
});

teste('filtro de nota com valor quebrado fica desligado', function () {
  localStorage.setItem('filtroNota8', 'abc');
  igual(lerFiltroNota(), false);
  localStorage.removeItem('filtroNota8');
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/rodar.js`
Expected: os 3 testes novos falham com "lerFiltroNota is not defined".

- [ ] **Step 3: Implementar `lerFiltroNota` / `salvarFiltroNota` em `js/armazenamento.js`**

Guarde `'1'` ou `'0'` na chave `filtroNota8`. Só `'1'` significa ligado. Use try/catch como `salvarMeusFilmes`. Use `var`, como o resto do arquivo.

- [ ] **Step 4: Rodar e ver passar**

Run: `node testes/rodar.js`
Expected: `Todos os testes passaram.`

- [ ] **Step 5: Commit**

```bash
git add js/armazenamento.js testes/armazenamento.teste.js
git commit -m "Guarda a escolha do filtro de nota 8+"
```

---

### Task 2: Regra da nota e filtro dos grupos

**Files:**
- Modify: `js/sugestoes.js` (adicionar no final)
- Test: `testes/sugestoes.teste.js` (adicionar no final)

**Interfaces:**
- Produces:
  - `NOTA_MINIMA = 8`, `VOTOS_MINIMOS = 200`
  - `passaNoFiltroNota(filme): boolean`
  - `filtrarGruposPorNota(grupos): grupos`: devolve grupos novos com `filmes` filtrados e sem os grupos vazios. Não altera os grupos recebidos.

- [ ] **Step 1: Escrever os testes que falham**

```js
teste('passaNoFiltroNota: acima de 8 com 200+ votos', function () {
  igual(passaNoFiltroNota({ vote_average: 8.1, vote_count: 200 }), true);
  igual(passaNoFiltroNota({ vote_average: 8, vote_count: 5000 }), false);   // 8,0 exato não passa
  igual(passaNoFiltroNota({ vote_average: 9.5, vote_count: 12 }), false);  // poucos votos
  igual(passaNoFiltroNota({ vote_average: 8.5 }), false);                   // sem vote_count
  igual(passaNoFiltroNota({}), false);
});

teste('filtrarGruposPorNota tira filmes e grupos vazios', function () {
  const alto = { id: 1, vote_average: 8.4, vote_count: 900 };
  const baixo = { id: 2, vote_average: 6.0, vote_count: 900 };
  const grupos = [
    { origem: { id: 10 }, filmes: [alto, baixo] },
    { origem: { id: 11 }, filmes: [baixo] }
  ];
  const r = filtrarGruposPorNota(grupos);
  igual(r.length, 1);
  igual(r[0].origem.id, 10);
  igual(r[0].filmes.map(function (f) { return f.id; }), [1]);
  igual(grupos[0].filmes.length, 2); // não altera o original
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/rodar.js`
Expected: os 2 testes novos falham com "passaNoFiltroNota is not defined".

- [ ] **Step 3: Implementar em `js/sugestoes.js`**

`passaNoFiltroNota` precisa de `typeof` número nos dois campos, `vote_average > NOTA_MINIMA` e `vote_count >= VOTOS_MINIMOS`.

- [ ] **Step 4: Rodar e ver passar**

Run: `node testes/rodar.js`
Expected: `Todos os testes passaram.`

- [ ] **Step 5: Commit**

```bash
git add js/sugestoes.js testes/sugestoes.teste.js
git commit -m "Adiciona a regra da nota 8+ e o filtro dos grupos de sugestões"
```

---

### Task 3: Top 10 filtrado na API

**Files:**
- Modify: `js/api.js` (função `obterEmAlta`)
- Test: `testes/api.teste.js` (ajustar o teste existente de `obterEmAlta` e adicionar novos)

**Interfaces:**
- Consumes: `passaNoFiltroNota` (Task 2). `sugestoes.js` carrega depois de `api.js`, mas a chamada só acontece em tempo de execução, então funciona.
- Produces: `obterEmAlta({ soNotaAlta } = {}): Promise<filme[]>`. Cada filme tem `{ id, title, overview, poster_path, backdrop_path, release_date, vote_average, vote_count }`.

- [ ] **Step 1: Ajustar o teste existente e escrever os novos**

No teste `obterEmAlta monta a busca e guarda só os campos que a tela usa`: adicionar `vote_count: 300` ao resultado falso e ao objeto esperado, e incluir `verdadeiro(!url.includes('vote_average.gte'));`.

```js
teste('obterEmAlta com soNotaAlta pede nota e votos e filtra > 8', async function () {
  localStorage.removeItem('cache:emAlta:nota8');
  const urls = [];
  const json = { results: [
    { id: 1, title: 'A', vote_average: 8.0, vote_count: 900 },
    { id: 2, title: 'B', vote_average: 8.6, vote_count: 900 }
  ] };
  await apiComFetchFalso(apiFetchQueResponde(json, urls), async function () {
    const filmes = await obterEmAlta({ soNotaAlta: true });
    igual(filmes.map(function (f) { return f.id; }), [2]);
  });
  verdadeiro(urls[0].includes('vote_average.gte=8'));
  verdadeiro(urls[0].includes('vote_count.gte=200'));
});

teste('obterEmAlta guarda cada modo num cache separado', async function () {
  localStorage.removeItem('cache:emAlta');
  localStorage.removeItem('cache:emAlta:nota8');
  const urls = [];
  await apiComFetchFalso(apiFetchQueResponde({ results: [] }, urls), async function () {
    await obterEmAlta();
    await obterEmAlta({ soNotaAlta: true });
    await obterEmAlta({ soNotaAlta: true });
    igual(urls.length, 2);
  });
});
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/rodar.js`
Expected: o teste ajustado e os 2 novos falham.

- [ ] **Step 3: Implementar `obterEmAlta({ soNotaAlta } = {})` em `js/api.js`**

Chave de cache: `'emAlta:nota8'` se `soNotaAlta`, senão `'emAlta'`. No modo filtrado, adicionar `'vote_average.gte': NOTA_MINIMA` e `'vote_count.gte': VOTOS_MINIMOS` aos parâmetros e aplicar `.filter(passaNoFiltroNota)` depois do `map`. Guardar também `vote_count` no `map`. Atualizar o comentário da função.

- [ ] **Step 4: Rodar e ver passar**

Run: `node testes/rodar.js`
Expected: `Todos os testes passaram.`

- [ ] **Step 5: Commit**

```bash
git add js/api.js testes/api.teste.js
git commit -m "obterEmAlta ganha o modo só nota 8+ com cache próprio"
```

---

### Task 4: Botão na vitrine e filtro nas telas

**Files:**
- Modify: `js/tela-vitrine.js` (`criarTop10`, `renderizarVitrine`)
- Modify: `js/tela-sugestoes.js` (`renderizarSugestoes` e o ouvinte do evento)
- Modify: `estilo.css` (perto de `#vitrine .top10`, linha ~389)

**Interfaces:**
- Consumes: `lerFiltroNota`, `salvarFiltroNota` (Task 1), `filtrarGruposPorNota` (Task 2), `obterEmAlta({ soNotaAlta })` (Task 3).
- Produces: o evento `document` `filtroNotaMudou` (sem dados; quem ouve chama `lerFiltroNota()`).

- [ ] **Step 1: Vitrine**

- Em `criarTop10(filmes, filtroLigado)`: o cabeçalho passa a ser uma linha com o `h2` (texto conforme as Global Constraints) e um `<button class="botao botao-filtro-nota" aria-pressed="true|false">Só nota 8+</button>`. O clique chama `salvarFiltroNota(!ligado)`, depois `avisarSeNaoSalvou(...)`, e dispara `filtroNotaMudou`.
- Em `renderizarVitrine`: ler `lerFiltroNota()`, chamar `obterEmAlta({ soNotaAlta: ligado })` e descartar respostas atrasadas com um contador (`let numeroDaVitrine = 0`), como `numeroDoDetalhe`. Se a lista vier vazia com o filtro ligado, ainda assim desenhar o Top 10 (só o cabeçalho com o botão), para o usuário poder desligar o filtro. Sem destaque nesse caso.
- Ouvir `filtroNotaMudou` → `renderizarVitrine()`.

- [ ] **Step 2: Sugestões**

Em `renderizarSugestoes`, depois de `montarSugestoes`: se `lerFiltroNota()`, aplicar `filtrarGruposPorNota(grupos)`. Se o filtro estiver ligado e não sobrar nenhum grupo, mostrar o aviso das Global Constraints no lugar da mensagem atual de lista vazia. Ouvir `filtroNotaMudou` → `renderizarSugestoes()` (as recomendações estão em cache, então é rápido).

- [ ] **Step 3: CSS**

A linha do título do Top 10 usa `display: flex; align-items: center; justify-content: space-between; gap; flex-wrap: wrap`. O `.botao-filtro-nota[aria-pressed="true"]` usa o mesmo destaque de `.botao-avaliacao.ativo`. No celular (o bloco `@media` perto da linha 564), o botão quebra para baixo do título.

- [ ] **Step 4: Rodar os testes**

Run: `node testes/rodar.js`
Expected: `Todos os testes passaram.`

- [ ] **Step 5: Verificar no navegador**

Abrir `index.html` (com `config.js` válido) e conferir:
1. Desligado: a página está igual à de hoje.
2. Ao ligar: o título muda, o Top 10 mostra 10 filmes com ⭐ acima de 8,0, o destaque muda e os grupos perdem os filmes de nota baixa.
3. Recarregar a página: o filtro continua ligado.
4. Desligar: tudo volta ao normal.
5. No celular (DevTools, 390px): o botão fica legível e não se sobrepõe ao título.

- [ ] **Step 6: Commit**

```bash
git add js/tela-vitrine.js js/tela-sugestoes.js estilo.css
git commit -m "Adiciona o botão Só nota 8+ na aba Sugestões"
```
