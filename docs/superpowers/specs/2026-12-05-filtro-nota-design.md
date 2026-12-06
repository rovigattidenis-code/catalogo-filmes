# Filtro "Só nota 8+" na aba Sugestões — design

**Tamanho:** mudança pequena.

## Intenção

Na página inicial (aba Sugestões), o usuário pode ligar um filtro para ver só filmes bem avaliados: nota **acima de 8** no TMDB (a ⭐ que o app já mostra). O usuário escolheu usar a nota do TMDB, não a do IMDB.

## Objetivos

- Um único botão liga/desliga: **"Só nota 8+"**. Não há outros valores de nota.
- Ligado, o filtro vale para a página inteira: o destaque do topo, o Top 10 e os grupos "Porque você gostou de X".
- O app lembra a escolha (localStorage): quem deixou ligado encontra ligado na próxima visita.

## Fora do escopo

- Nota do IMDB (precisaria do OMDb, com outra chave e uma chamada por filme).
- Filtro de nota no Catálogo e em "Meus filmes".
- Escolher outro valor de corte (7, 7,5…).

## Anti-objetivos

- O Top 10 filtrado aparecer com 2 ou 3 filmes. Ele precisa continuar tendo 10.
- Filmes com nota alta e quase nenhum voto passarem no filtro (ex.: 9,5 com 12 votos).

## Regra da nota (decisão do Claude)

O filme passa se `vote_average > 8` **e** `vote_count >= 200`. O mínimo de votos evita notas sem base. "Acima de 8" segue o pedido ao pé da letra; se o usuário preferir "8 ou mais", basta trocar `>` por `>=`.

## Abordagens consideradas

1. **Top 10 pedido já filtrado ao TMDB + grupos filtrados no navegador (escolhida).** Com o filtro ligado, `/discover/movie` recebe `vote_average.gte=8` e `vote_count.gte=200`, então sempre vêm 10 filmes ou mais. O resultado fica num cache separado (`emAlta:nota8`). Os grupos de sugestões já trazem `vote_average`/`vote_count` das recomendações e são filtrados localmente. Um grupo que fique vazio some.
2. **Filtrar tudo no navegador, a partir da lista atual de em alta.** É mais simples, mas a lista tem cerca de 20 filmes e sobrariam poucos acima de 8. Fere o anti-objetivo do Top 10.
3. **Filtro só em uma das partes (só Top 10 ou só grupos).** Descartada: o usuário aceitou a sugestão de filtrar tudo.

Observação: o TMDB não tem filtro "maior que", só `gte` (maior ou igual). O resultado da API passa pelo mesmo filtro local para cumprir o "> 8" exato.

## Como fica na tela

O botão fica na linha do título do Top 10, logo abaixo do destaque:

```
╔═ DESTAQUE ════════════════════╗
╚═══════════════════════════════╝
Top 10 no streaming hoje              [☐ Só nota 8+]
▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢ ▢
Porque você gostou de X
▢ ▢ ▢
```

Com o filtro ligado, o título vira "Top 10 com nota 8+ no streaming hoje". O selo do destaque ("Nº N no streaming hoje") mostra a posição dentro da lista filtrada.

Se, com o filtro ligado, nenhum grupo de sugestões sobrar, aparece: "Nenhuma sugestão com nota acima de 8 agora. Desligue o filtro para ver todas."

## Peças (decisão do Claude)

- `js/armazenamento.js`: `lerFiltroNota()` / `salvarFiltroNota(ligado)` (chave `filtroNota8`).
- `js/api.js`: `obterEmAlta({ soNotaAlta })` com chave de cache diferente para cada modo. O cache passa a guardar também `vote_count`.
- `js/sugestoes.js`: função pura `passaNoFiltroNota(filme)` e filtragem dos grupos, ambas testáveis em `testes/`.
- `js/tela-vitrine.js` e `js/tela-sugestoes.js`: o botão e o redesenho das duas partes quando ele muda.

## Para quem for construir

- O estilo do botão deve seguir os botões/filtros existentes em `estilo.css`.
- Acessibilidade: usar um `<button aria-pressed>` ou um checkbox com rótulo.
- Usar a mesma tratativa de erro que a vitrine já usa (`mostrarErro`).
