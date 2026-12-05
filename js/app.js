// Liga os cliques das abas e abre em "Sugestões".
let catalogoIniciado = false;

document.querySelectorAll('.botao-aba').forEach(function (botao) {
  botao.addEventListener('click', function () {
    mostrarAba(botao.dataset.aba);
    // O catálogo só carrega na primeira vez que a aba é aberta.
    if (botao.dataset.aba === 'catalogo' && !catalogoIniciado) {
      catalogoIniciado = true;
      iniciarCatalogo();
    }
  });
});

renderizarMeusFilmes();
mostrarAba('sugestoes');
