# Revisão geral do Catálogo de Filmes — Plano de execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** Ler todo o código do app e entregar no chat uma lista de bugs e trechos confusos, do mais grave para o menos grave.

**Arquitetura:** Revisão só de leitura. Nenhum arquivo do app é alterado. Cada tarefa revisa um grupo de arquivos e anota achados; a última junta, confere e entrega.

**Tecnologia:** HTML + CSS + JavaScript puro, aberto via `file://`, dados da API do TMDB.

**Spec:** `docs/superpowers/specs/2026-12-05-revisao-geral-design.md` (contexto do app: `docs/superpowers/specs/2026-12-05-catalogo-filmes-design.md`)

## Restrições globais

- Não corrigir nada. Não editar arquivos em `js/`, `index.html`, `estilo.css`, `testes/`.
- Cada achado precisa de: arquivo e linha, o que está errado, exemplo concreto de quando falha.
- Ordem da entrega: bugs graves → bugs menores → código confuso para iniciante.
- Entrega no chat, não em arquivo.
- Achado sem prova não entra. Na dúvida, reler o trecho antes de anotar.

## Foco da revisão

Situações que os testes atuais não cobrem e que mais provavelmente afetam o usuário:

1. Telas sem teste (`tela-*.js`, `telas.js`): cliques repetidos, troca rápida de aba, resposta da API que chega depois de o usuário sair da tela.
2. API fora do ar, sem internet ou chave inválida: cada tela deve mostrar uma mensagem clara, não ficar vazia ou travada.
3. Dados faltando do TMDB: filme sem pôster, sem imagem de fundo, sem sinopse, sem "onde assistir" no Brasil.
4. Importar um arquivo errado ou corrompido em Meus filmes: não pode apagar a lista existente.
5. Último commit (vitrine, Top 10, detalhe): poucos ou nenhum filme em alta, títulos longos, tela estreita.

---

### Tarefa 1: Lógica e dados

**Arquivos:** `js/api.js`, `js/armazenamento.js`, `js/sugestoes.js` (ler junto com `testes/*.teste.js` para saber o que já está coberto)

- [ ] **Passo 1:** Rodar `node testes/rodar.js`. Esperado: "Todos os testes passaram."
- [ ] **Passo 2:** Ler `api.js`: cache (validade, chave do cache, dados corrompidos), tratamento de erro HTTP, `obterEmAlta()` (nova no último commit, sem teste).
- [ ] **Passo 3:** Ler `armazenamento.js`: leitura de `localStorage` inválido, exportar/importar (itens 4 do Foco).
- [ ] **Passo 4:** Ler `sugestoes.js`: lista vazia de 👍, filmes repetidos, filmes já marcados aparecendo como sugestão.
- [ ] **Passo 5:** Anotar achados no formato das Restrições globais.

### Tarefa 2: Telas

**Arquivos:** `js/app.js`, `js/telas.js`, `js/tela-catalogo.js`, `js/tela-meus-filmes.js`, `js/tela-sugestoes.js`, `js/tela-vitrine.js`, `index.html`

- [ ] **Passo 1:** Ler `index.html` e `app.js`: ordem dos `<script>`, funções usadas antes de existirem, mensagem quando falta `config.js`.
- [ ] **Passo 2:** Ler cada `tela-*.js` e `telas.js` checando os itens 1, 2 e 3 do Foco.
- [ ] **Passo 3:** Ler `tela-vitrine.js` e as mudanças do último commit (`git show 3a7b5b3`) checando o item 5 do Foco.
- [ ] **Passo 4:** Procurar texto vindo da API inserido como HTML sem escapar (título ou sinopse com `<`).
- [ ] **Passo 5:** Anotar achados.

### Tarefa 3: Visual

**Arquivos:** `estilo.css`

- [ ] **Passo 1:** Ler o CSS procurando classes usadas no JS/HTML que não existem no CSS, e o contrário.
- [ ] **Passo 2:** Checar tela estreita (`@media`), cabeçalho fixo cobrindo conteúdo, contraste de texto sobre imagem.
- [ ] **Passo 3:** Anotar achados.

### Tarefa 4: Conferir e entregar

- [ ] **Passo 1:** Reler o trecho de cada achado e descartar os que não se confirmam.
- [ ] **Passo 2:** Ordenar: bugs graves → bugs menores → código confuso para iniciante.
- [ ] **Passo 3:** Entregar a lista no chat, cada item com link `arquivo:linha`, explicação simples e exemplo de quando falha.
- [ ] **Passo 4:** Perguntar ao usuário quais achados ele quer corrigir.
