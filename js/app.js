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
    }
  });
});

limparCacheVencido(); // apaga do navegador o cache velho
renderizarQuero();
renderizarAssistido();
mostrarAba('sugestoes');
renderizarSugestoes();
renderizarVitrine();

// O cabeçalho é fixo e sua altura varia (e-mail da conta, abas em duas linhas).
// Medimos a altura e guardamos em --altura-topo para o CSS do celular usar.
// O ResizeObserver avisa sempre que o cabeçalho muda de tamanho (ao entrar/sair,
// girar a tela...), então não precisamos ouvir "resize" nem "contaMudou".
function medirTopo() {
  var topo = document.getElementById('topo');
  document.documentElement.style.setProperty('--altura-topo', topo.offsetHeight + 'px');
}
medirTopo();
if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(medirTopo).observe(document.getElementById('topo'));
} else {
  window.addEventListener('resize', medirTopo); // navegador sem ResizeObserver
}

// O cabeçalho fica transparente sobre o destaque e escurece quando a página rola.
window.addEventListener('scroll', function () {
  document.getElementById('topo').classList.toggle('rolou', window.scrollY > 40);
});
