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
    // As sugestões só recalculam se algo foi marcado desde o último cálculo.
    if (botao.dataset.aba === 'sugestoes' && telaSugestoes.desatualizada) {
      renderizarSugestoes();
renderizarVitrine();

// O cabeçalho fica transparente sobre o destaque e escurece quando a página rola.
window.addEventListener('scroll', function () {
  document.getElementById('topo').classList.toggle('rolou', window.scrollY > 40);
});
    }
  });
});

limparCacheVencido(); // apaga do navegador o cache velho
renderizarMeusFilmes();
mostrarAba('sugestoes');
renderizarSugestoes();
renderizarVitrine();

// O cabeçalho fica transparente sobre o destaque e escurece quando a página rola.
window.addEventListener('scroll', function () {
  document.getElementById('topo').classList.toggle('rolou', window.scrollY > 40);
});
