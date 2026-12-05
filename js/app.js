// Liga os cliques das abas e abre em "Sugestões".
document.querySelectorAll('.botao-aba').forEach(function (botao) {
  botao.addEventListener('click', function () {
    mostrarAba(botao.dataset.aba);
  });
});

mostrarAba('sugestoes');
