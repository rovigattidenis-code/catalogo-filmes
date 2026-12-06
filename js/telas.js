// Controle das abas. nome: 'sugestoes' | 'catalogo' | 'quero' | 'assistido'
function mostrarAba(nome) {
  document.querySelectorAll('main section').forEach(function (secao) {
    secao.hidden = secao.id !== 'aba-' + nome;
  });
  document.querySelectorAll('.botao-aba').forEach(function (botao) {
    botao.classList.toggle('ativa', botao.dataset.aba === nome);
  });
  // O destaque do topo e o Top 10 só aparecem na aba Sugestões.
  document.getElementById('vitrine').hidden = nome !== 'sugestoes';
}

// ---------- Mensagens de erro ----------

// Mostra a mensagem de erro dentro do container.
// tentarDeNovo: função chamada ao clicar em "Tentar de novo" (só para erros de rede/outros).
function mostrarErro(container, erro, tentarDeNovo) {
  console.error(erro);
  container.textContent = '';
  const texto = document.createElement('p');
  texto.className = 'erro';
  container.appendChild(texto);

  if (erro && (erro.tipo === 'semChave' || erro.tipo === 'chaveInvalida')) {
    texto.textContent = 'Chave do TMDB não configurada ou inválida. Siga o LEIA-ME.md para configurar.';
    return;
  }
  texto.textContent = 'Não foi possível carregar. Verifique sua internet.';
  const botao = document.createElement('button');
  botao.className = 'botao';
  botao.textContent = 'Tentar de novo';
  botao.addEventListener('click', tentarDeNovo);
  container.appendChild(botao);
}

// Mostra o erro de carregar a lista do Supabase, com o botão "Tentar de novo".
function mostrarErroDaLista(container) {
  container.textContent = '';
  const texto = document.createElement('p');
  texto.className = 'erro';
  texto.textContent = 'Não foi possível carregar sua lista. Verifique sua internet.';
  const botao = document.createElement('button');
  botao.className = 'botao';
  botao.textContent = 'Tentar de novo';
  botao.addEventListener('click', function () { carregarMinhaLista(); });
  container.append(texto, botao);
}

// ---------- Serviços de streaming (logos) ----------

// Escreve no elemento a lista de serviços de um filme, ou o aviso de "fora do streaming".
function mostrarServicos(elemento, provedoresBR) {
  desenharServicos(elemento, servicosDe(provedoresBR));
}

// Escreve as etiquetas/logos de uma lista [{ id, nome, logo }] (lista vazia = fora do streaming).
function desenharServicos(elemento, servicos) {
  elemento.textContent = '';
  if (servicos.length === 0) {
    const aviso = document.createElement('span');
    aviso.className = 'fora-streaming';
    aviso.textContent = 'Fora do streaming no Brasil';
    elemento.appendChild(aviso);
    return;
  }
  servicos.forEach(function (servico) {
    if (servico.logo) {
      const logo = document.createElement('img');
      logo.className = 'logo-servico';
      logo.src = servico.logo;
      logo.alt = servico.nome;
      logo.title = servico.nome;
      elemento.appendChild(logo);
    } else {
      const nome = document.createElement('span');
      nome.className = 'etiqueta-servico';
      nome.textContent = servico.nome;
      elemento.appendChild(nome);
    }
  });
}

// ---------- Cartão de filme ----------

// Cria o cartão clicável de um filme (pôster + título + espaço dos serviços).
function criarCartaoFilme(filme) {
  const cartao = document.createElement('div');
  cartao.className = 'cartao';
  cartao.tabIndex = 0;
  cartao.setAttribute('role', 'button');
  cartao.dataset.id = filme.id;

  const endereco = urlImagem(filme.poster_path);
  if (endereco) {
    const imagem = document.createElement('img');
    imagem.src = endereco;
    imagem.alt = 'Pôster de ' + filme.title;
    imagem.loading = 'lazy';
    cartao.appendChild(imagem);
  } else {
    const quadro = document.createElement('div');
    quadro.className = 'sem-poster';
    quadro.textContent = filme.title;
    cartao.appendChild(quadro);
  }

  const titulo = document.createElement('p');
  titulo.className = 'titulo-cartao';
  const ano = (filme.release_date || '').slice(0, 4);
  titulo.textContent = ano ? filme.title + ' (' + ano + ')' : filme.title;
  cartao.appendChild(titulo);

  const servicos = document.createElement('div');
  servicos.className = 'servicos';
  cartao.appendChild(servicos);

  cartao.addEventListener('click', function () { abrirDetalhe(filme.id); });
  cartao.addEventListener('keydown', function (evento) {
    if (evento.key === 'Enter' || evento.key === ' ') {
      evento.preventDefault();
      abrirDetalhe(filme.id);
    }
  });
  return cartao;
}

// Cria um botão pequeno do cartão (usado nas abas Quero assistir e Assistido).
// O clique não abre o detalhe.
function criarBotaoDoCartao(texto, aoClicar) {
  const botao = document.createElement('button');
  botao.className = 'botao';
  botao.textContent = texto;
  botao.disabled = minhaLista.gravando; // um clique por vez
  botao.dataset.desligaAoGravar = 'sim';
  botao.addEventListener('click', function (evento) {
    evento.stopPropagation(); // não abre o detalhe
    aoClicar();
  });
  return botao;
}

// Busca "onde assistir" de cada cartão, 5 por vez, e preenche o espaço .servicos.
function preencherServicosDosCartoes(cartoes) {
  return emLotes(cartoes, 5, async function (cartao) {
    try {
      const provedores = await obterOndeAssistir(Number(cartao.dataset.id));
      mostrarServicos(cartao.querySelector('.servicos'), provedores);
    } catch (erro) {
      // Se falhar, o cartão fica sem etiquetas. Não atrapalha o resto.
    }
  });
}

// ---------- Janela de detalhe ----------

let numeroDoDetalhe = 0; // evita que um detalhe antigo apareça por cima de um novo

function formatarDuracao(minutos) {
  if (!minutos) return '';
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return horas > 0 ? horas + 'h ' + resto + 'min' : resto + 'min';
}

function formatarNota(nota) {
  if (!nota) return 'Sem nota';
  return '⭐ ' + nota.toFixed(1).replace('.', ',');
}

// Abre a janela com os detalhes de um filme.
async function abrirDetalhe(id) {
  const janela = document.getElementById('detalhe');
  const numero = ++numeroDoDetalhe;

  janela.textContent = '';
  const fechar = document.createElement('button');
  fechar.className = 'fechar';
  fechar.textContent = '✕';
  fechar.setAttribute('aria-label', 'Fechar');
  fechar.addEventListener('click', function () { janela.close(); });
  // Ao fechar, se algo foi marcado e a aba Sugestões está aberta, atualiza as sugestões.
  janela.onclose = function () {
    if (telaSugestoes.desatualizada && !document.getElementById('aba-sugestoes').hidden) {
      renderizarSugestoes();
    }
  };
  janela.appendChild(fechar);

  const conteudo = document.createElement('div');
  conteudo.className = 'detalhe-carregando';
  conteudo.textContent = 'Carregando...';
  janela.appendChild(conteudo);
  if (!janela.open) janela.showModal();

  try {
    const filme = await obterDetalhe(id);
    if (numero !== numeroDoDetalhe) return;
    montarDetalhe(conteudo, filme);
  } catch (erro) {
    if (numero !== numeroDoDetalhe) return;
    mostrarErro(conteudo, erro, function () { abrirDetalhe(id); });
  }
}

// Monta o conteúdo da janela de detalhe.
function montarDetalhe(conteudo, filme) {
  conteudo.textContent = '';
  conteudo.className = ''; // tira o estilo de "Carregando..." (classe detalhe-carregando)

  // No topo: a imagem larga do filme com o título por cima (ou o pôster, se não houver).
  const banner = document.createElement('div');
  banner.className = 'detalhe-banner';
  const endereco = urlImagem(filme.backdrop_path, 'w1280') || urlImagem(filme.poster_path, 'w500');
  if (endereco) {
    const imagem = document.createElement('img');
    imagem.src = endereco;
    imagem.alt = '';
    banner.appendChild(imagem);
  }
  const titulo = document.createElement('h2');
  titulo.textContent = filme.title;
  banner.appendChild(titulo);
  conteudo.appendChild(banner);

  const texto = document.createElement('div');
  texto.className = 'detalhe-texto';
  conteudo.appendChild(texto);

  const ano = (filme.release_date || '').slice(0, 4);
  const generos = (filme.genres || []).map(function (g) { return g.name; }).join(', ');
  const infos = [ano, generos, formatarDuracao(filme.runtime), formatarNota(filme.vote_average)];
  const linhaInfo = document.createElement('p');
  linhaInfo.className = 'detalhe-info';
  infos.filter(function (i) { return i; }).forEach(function (parte) {
    const item = document.createElement('span');
    item.textContent = parte;
    linhaInfo.appendChild(item);
  });
  texto.appendChild(linhaInfo);

  const sinopse = document.createElement('p');
  sinopse.textContent = filme.overview || 'Sem sinopse disponível.';
  texto.appendChild(sinopse);

  const tituloOnde = document.createElement('h3');
  tituloOnde.textContent = 'Onde assistir';
  texto.appendChild(tituloOnde);
  const onde = document.createElement('div');
  onde.className = 'servicos';
  const resultados = (filme['watch/providers'] && filme['watch/providers'].results) || {};
  mostrarServicos(onde, resultados.BR || null);
  texto.appendChild(onde);

  // Os botões usam o formato de item da lista, não o do TMDB.
  texto.appendChild(criarBotoesDaLista({
    id: filme.id,
    titulo: filme.title,
    poster: filme.poster_path,
    ano: (filme.release_date || '').slice(0, 4)
  }));
}

// Cria os quatro botões da lista: "+ Quero assistir", 👍, 👎 e ❤️.
// filme: { id, titulo, poster, ano }. O botão ativo fica destacado; clicar nele de novo desmarca.
function criarBotoesDaLista(filme) {
  const caixa = document.createElement('div');
  caixa.className = 'avaliacao';

  const opcoes = [
    { acao: 'quero', texto: '+ Quero assistir' },
    { acao: 'gostei', texto: '👍 Assisti e gostei' },
    { acao: 'naoGostei', texto: '👎 Assisti e não gostei' },
    { acao: 'favorito', texto: '❤️' }
  ];
  const botoes = [];

  opcoes.forEach(function (opcao) {
    const botao = document.createElement('button');
    botao.className = 'botao botao-avaliacao';
    botao.textContent = opcao.texto;
    if (opcao.acao === 'favorito') botao.setAttribute('aria-label', 'Favorito');
    botao.addEventListener('click', function () {
      if (!usuarioAtual()) {
        abrirLogin('Entre para salvar seus filmes');
        return;
      }
      mudarFilme(filme, opcao.acao); // a caixa se redesenha pelos eventos
    });
    caixa.appendChild(botao);
    botoes.push({ acao: opcao.acao, elemento: botao });
  });

  // Diz se o botão de uma ação deve ficar destacado para este item.
  function estaAtivo(acao, item) {
    if (!item) return false;
    if (acao === 'quero') return item.status === 'quero';
    if (acao === 'favorito') return item.favorito;
    return item.status === 'assistido' && item.avaliacao === acao;
  }

  function redesenhar() {
    const item = itemDe(filme.id);
    const logado = usuarioAtual() !== null;
    const esperando = minhaLista.estado !== 'pronta' || minhaLista.gravando;
    const assistido = item !== null && item.status === 'assistido';
    botoes.forEach(function (b) {
      const ativo = estaAtivo(b.acao, item);
      b.elemento.classList.toggle('ativo', ativo);
      b.elemento.setAttribute('aria-pressed', String(ativo));
      // Sem login os botões ficam ligados: o clique abre a janela de login.
      // Com login, ficam desligados enquanto a lista carrega ou grava.
      // O ❤️ só vale para filme assistido.
      b.elemento.disabled = (logado && esperando) || (b.acao === 'favorito' && !assistido);
    });
  }

  // Chamada pelos eventos da lista e da conta.
  function aoMudar() {
    // A janela foi fechada ou já mostra outro filme: esta caixa não aparece mais.
    // Para de ouvir, para os ouvintes não se acumularem a cada detalhe aberto.
    const janela = caixa.closest('dialog');
    if (!caixa.isConnected || !janela || !janela.open) {
      document.removeEventListener('meusFilmesMudou', aoMudar);
      document.removeEventListener('estadoDaListaMudou', aoMudar);
      document.removeEventListener('contaMudou', aoMudar);
      return;
    }
    redesenhar();
  }

  document.addEventListener('meusFilmesMudou', aoMudar);
  document.addEventListener('estadoDaListaMudou', aoMudar);
  document.addEventListener('contaMudou', aoMudar);
  redesenhar();
  return caixa;
}
