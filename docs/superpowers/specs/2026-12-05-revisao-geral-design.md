# Revisão geral do Catálogo de Filmes — Design curto

Data: 2026-12-05

## Intenção e porquê

O usuário quer uma revisão geral do app para encontrar bugs e problemas. O motivo
principal é **ver como a skill de brainstorming funciona** na prática. Não há um
problema específico percebido no uso.

## Objetivos

- Encontrar bugs reais no código e mostrar quando cada um acontece.
- Encontrar trechos confusos demais para um iniciante (critério do design original).

## Fora do escopo

- Corrigir os problemas. Esta etapa só lista; o usuário decide depois o que consertar.
- Rodar o app no navegador (abordagem B).

## O que faria a revisão fracassar

- Uma lista longa de detalhes sem importância, escondendo os bugs que importam.
- Achados sem prova (sem arquivo, linha e exemplo concreto).

## Abordagens

| Abordagem | Vantagem | Desvantagem |
|---|---|---|
| **A) Ler todo o código e listar achados** ✅ escolhida pelo usuário | Rápida, cobre o app inteiro, sem precisar da chave do TMDB | Não vê problemas que só aparecem na tela |
| B) Rodar o app no navegador | Acha o que o usuário veria | Precisa de `config.js`, mais lenta, cobre menos código |
| C) `/code-review` no último commit | Ferramenta própria para revisão | Olha só o que mudou, não o app todo |

## Como será feita (decisões do Claude)

- Ler os 9 arquivos de `js/`, `index.html` e `estilo.css`, com foco maior no último
  commit (vitrine, Top 10, detalhe), que ainda não foi revisado.
- Cada achado: arquivo e linha, o que está errado e um exemplo concreto de quando falha.
- Ordem: bugs graves → bugs menores → código confuso para iniciante.
- Entrega: lista no chat (não um arquivo).
