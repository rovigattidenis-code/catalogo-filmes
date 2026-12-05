// Controle das abas. nome: 'sugestoes' | 'catalogo' | 'meus'
function mostrarAba(nome) {
  document.querySelectorAll('main section').forEach(function (secao) {
    secao.hidden = secao.id !== 'aba-' + nome;
  });
  document.querySelectorAll('.botao-aba').forEach(function (botao) {
    botao.classList.toggle('ativa', botao.dataset.aba === nome);
  });
}
