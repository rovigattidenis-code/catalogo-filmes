// ---------- Aba Sugestões ----------

const telaSugestoes = {
  numeroDoCalculo: 0,      // sobe a cada cálculo; resultado antigo é descartado
  desatualizada: false     // algo foi marcado desde o último cálculo?
};

// Cria um grupo: título "Porque você gostou de X" + fileira horizontal de cartões.
function criarGrupoDeSugestoes(grupo) {
  const bloco = document.createElement('div');
  bloco.className = 'grupo-sugestoes';

  const titulo = document.createElement('h2');
  titulo.append('Porque você gostou de ');
  const destaque = document.createElement('em');
  destaque.textContent = grupo.origem.titulo;
  titulo.appendChild(destaque);
  bloco.appendChild(titulo);

  const fileira = document.createElement('div');
  fileira.className = 'fileira';
  grupo.filmes.forEach(function (filme) {
    const cartao = criarCartaoFilme(filme);
    desenharServicos(cartao.querySelector('.servicos'), filme.servicos);
    fileira.appendChild(cartao);
  });
  bloco.appendChild(fileira);
  return bloco;
}

// Calcula e desenha as sugestões.
async function renderizarSugestoes() {
  const numero = ++telaSugestoes.numeroDoCalculo;
  telaSugestoes.desatualizada = false;
  const secao = document.getElementById('aba-sugestoes');

  // Sem login: convida para entrar (a vitrine "Em alta" continua aparecendo em cima).
  if (minhaLista.estado === 'semLogin') {
    secao.textContent = '';
    const caixa = document.createElement('div');
    caixa.className = 'convite';
    const chamada = document.createElement('h2');
    chamada.textContent = 'Suas sugestões aparecem aqui';
    const aviso = document.createElement('p');
    aviso.textContent = 'Entre para receber sugestões a partir dos filmes que você assistiu.';
    const botao = document.createElement('button');
    botao.className = 'botao botao-primario';
    botao.textContent = 'Entrar';
    botao.addEventListener('click', function () { abrirLogin(); });
    caixa.append(chamada, aviso, botao);
    secao.appendChild(caixa);
    return;
  }
  if (minhaLista.estado === 'carregando') {
    secao.textContent = '';
    const carregandoLista = document.createElement('p');
    carregandoLista.textContent = 'Carregando sua lista…';
    secao.appendChild(carregandoLista);
    return;
  }
  if (minhaLista.estado === 'erro') {
    mostrarErroDaLista(secao);
    return;
  }

  const meusFilmes = lerMeusFilmes();

  if (!meusFilmes.some(function (f) { return f.avaliacao === 'gostei'; })) {
    secao.textContent = '';
    const caixa = document.createElement('div');
    caixa.className = 'convite';
    const chamada = document.createElement('h2');
    chamada.textContent = 'Suas sugestões aparecem aqui';
    const aviso = document.createElement('p');
    aviso.textContent = 'Marque filmes que você já viu no Catálogo para receber sugestões.';
    const botao = document.createElement('button');
    botao.className = 'botao botao-primario';
    botao.textContent = 'Ir para o Catálogo';
    botao.addEventListener('click', function () {
      mostrarAba('catalogo');
      if (!catalogoIniciado) {
        catalogoIniciado = true;
        iniciarCatalogo();
      }
    });
    caixa.append(chamada, aviso, botao);
    secao.appendChild(caixa);
    return;
  }

  secao.textContent = '';
  const carregando = document.createElement('p');
  carregando.textContent = 'Carregando sugestões…';
  secao.appendChild(carregando);

  try {
    let grupos = await montarSugestoes(meusFilmes);
    if (numero !== telaSugestoes.numeroDoCalculo) return; // chegou atrasado: descarta

    const filtroLigado = lerFiltroNota();
    if (filtroLigado) grupos = filtrarGruposPorNota(grupos);

    secao.textContent = '';
    if (grupos.length === 0) {
      const vazio = document.createElement('p');
      vazio.textContent = filtroLigado
        ? 'Nenhuma sugestão com nota acima de 8 agora. Desligue o filtro para ver todas.'
        : 'Nenhuma sugestão disponível em streaming agora. Marque mais filmes!';
      secao.appendChild(vazio);
      return;
    }
    grupos.forEach(function (grupo) { secao.appendChild(criarGrupoDeSugestoes(grupo)); });
  } catch (erro) {
    if (numero !== telaSugestoes.numeroDoCalculo) return;
    mostrarErro(secao, erro, renderizarSugestoes);
  }
}

// Ligou ou desligou o filtro de nota 8+: redesenha (as recomendações estão em cache).
document.addEventListener('filtroNotaMudou', function () {
  renderizarSugestoes();
});

// Marcou ou desmarcou algo: a próxima vez que a aba abrir, recalcula.
document.addEventListener('meusFilmesMudou', function () {
  telaSugestoes.desatualizada = true;
});

// A lista entrou, saiu, carregou ou deu erro: redesenha as sugestões.
// Ignora quando só começou/terminou uma gravação (detail.soGravando).
document.addEventListener('estadoDaListaMudou', function (evento) {
  if (evento.detail && evento.detail.soGravando) return;
  renderizarSugestoes();
});
