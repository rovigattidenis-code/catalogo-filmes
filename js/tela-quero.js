// ---------- Aba Quero assistir ----------

// Cria o cartão de um filme da lista, com o botão "Remover".
function criarCartaoQuero(item) {
  // Converte para o formato do TMDB que o cartão do catálogo espera.
  const cartao = criarCartaoFilme({
    id: item.id,
    title: item.titulo,
    poster_path: item.poster,
    release_date: item.ano
  });

  const botoes = document.createElement('div');
  botoes.className = 'acoes-cartao';
  // Clicar em "quero" num filme que já está em "quero" tira ele da lista.
  botoes.appendChild(criarBotaoDoCartao('Remover', function () {
    mudarFilme(item, 'quero');
  }));
  // Enter/espaço no botão não devem abrir o detalhe (o cartão escuta o teclado).
  botoes.addEventListener('keydown', function (evento) { evento.stopPropagation(); });
  cartao.appendChild(botoes);
  return cartao;
}

// Escreve um texto simples dentro da aba.
function mostrarTextoNoQuero(secao, texto) {
  const paragrafo = document.createElement('p');
  paragrafo.textContent = texto;
  secao.appendChild(paragrafo);
}

// Desenha a aba de acordo com o estado da lista.
function renderizarQuero() {
  const secao = document.getElementById('aba-quero');
  secao.textContent = '';
  const estado = minhaLista.estado;

  if (estado === 'semLogin') {
    mostrarTextoNoQuero(secao, 'Entre para ver sua lista');
    const entrar = document.createElement('button');
    entrar.className = 'botao botao-primario';
    entrar.textContent = 'Entrar';
    entrar.addEventListener('click', function () { abrirLogin(); });
    secao.appendChild(entrar);
    return;
  }
  if (estado === 'carregando') {
    mostrarTextoNoQuero(secao, 'Carregando sua lista…');
    return;
  }
  if (estado === 'erro') {
    mostrarErroDaLista(secao);
    return;
  }

  const itens = filmesQuero(lerMeusFilmes());
  if (itens.length === 0) {
    mostrarTextoNoQuero(secao, 'Nenhum filme em Quero assistir ainda.');
    return;
  }
  const grade = document.createElement('div');
  grade.className = 'grade';
  itens.forEach(function (item) { grade.appendChild(criarCartaoQuero(item)); });
  secao.appendChild(grade);
}

// Quando a lista ou o estado muda (aqui ou no detalhe), redesenha a aba.
document.addEventListener('meusFilmesMudou', renderizarQuero);
document.addEventListener('estadoDaListaMudou', function (evento) {
  if (evento.detail && evento.detail.soGravando) {
    // Só começou/terminou uma gravação: liga ou desliga os botões, sem redesenhar tudo.
    document.querySelectorAll('#aba-quero button').forEach(function (botao) {
      if (botao.dataset.desligaAoGravar) {
        botao.disabled = minhaLista.gravando;
      }
    });
    return;
  }
  renderizarQuero();
});
