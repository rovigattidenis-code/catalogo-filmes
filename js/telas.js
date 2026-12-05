// Controle das abas. nome: 'sugestoes' | 'catalogo' | 'meus'
function mostrarAba(nome) {
  document.querySelectorAll('main section').forEach(function (secao) {
    secao.hidden = secao.id !== 'aba-' + nome;
  });
  document.querySelectorAll('.botao-aba').forEach(function (botao) {
    botao.classList.toggle('ativa', botao.dataset.aba === nome);
  });
}

// ---------- Mensagens de erro ----------

// Mostra a mensagem de erro dentro do container.
// tentarDeNovo: função chamada ao clicar em "Tentar de novo" (só para erros de rede/outros).
function mostrarErro(container, erro, tentarDeNovo) {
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

// ---------- Serviços de streaming (logos) ----------

// Escreve no elemento a lista de serviços de um filme, ou o aviso de "fora do streaming".
function mostrarServicos(elemento, provedoresBR) {
  elemento.textContent = '';
  if (!estaEmStreaming(provedoresBR)) {
    const aviso = document.createElement('span');
    aviso.className = 'fora-streaming';
    aviso.textContent = 'Fora do streaming no Brasil';
    elemento.appendChild(aviso);
    return;
  }
  servicosDe(provedoresBR).forEach(function (servico) {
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
  fechar.className = 'botao fechar';
  fechar.textContent = 'Fechar';
  fechar.addEventListener('click', function () { janela.close(); });
  janela.appendChild(fechar);

  const conteudo = document.createElement('div');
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
  conteudo.className = 'detalhe-corpo';

  const endereco = urlImagem(filme.poster_path, 'w500');
  if (endereco) {
    const imagem = document.createElement('img');
    imagem.className = 'detalhe-poster';
    imagem.src = endereco;
    imagem.alt = 'Pôster de ' + filme.title;
    conteudo.appendChild(imagem);
  }

  const texto = document.createElement('div');
  texto.className = 'detalhe-texto';
  conteudo.appendChild(texto);

  const titulo = document.createElement('h2');
  titulo.textContent = filme.title;
  texto.appendChild(titulo);

  const ano = (filme.release_date || '').slice(0, 4);
  const generos = (filme.genres || []).map(function (g) { return g.name; }).join(', ');
  const infos = [ano, generos, formatarDuracao(filme.runtime), formatarNota(filme.vote_average)];
  const linhaInfo = document.createElement('p');
  linhaInfo.className = 'detalhe-info';
  linhaInfo.textContent = infos.filter(function (i) { return i; }).join(' · ');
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

  texto.appendChild(criarBotoesDeAvaliacao(filme));
}

// Cria os botões 👍 / 👎. O botão ativo fica destacado; clicar nele de novo desmarca.
function criarBotoesDeAvaliacao(filme) {
  const caixa = document.createElement('div');
  caixa.className = 'avaliacao';

  const opcoes = [
    { valor: 'gostei', texto: '👍 Assisti e gostei' },
    { valor: 'naoGostei', texto: '👎 Assisti e não gostei' }
  ];
  const botoes = [];

  function atualizarDestaque() {
    const atual = avaliacaoDe(filme.id);
    botoes.forEach(function (b) { b.elemento.classList.toggle('ativo', b.valor === atual); });
  }

  opcoes.forEach(function (opcao) {
    const botao = document.createElement('button');
    botao.className = 'botao botao-avaliacao';
    botao.textContent = opcao.texto;
    botao.addEventListener('click', function () {
      if (avaliacaoDe(filme.id) === opcao.valor) {
        desmarcarFilme(filme.id);
      } else {
        marcarFilme({
          id: filme.id,
          titulo: filme.title,
          poster: filme.poster_path,
          ano: (filme.release_date || '').slice(0, 4)
        }, opcao.valor);
      }
      atualizarDestaque();
      document.dispatchEvent(new Event('meusFilmesMudou'));
    });
    caixa.appendChild(botao);
    botoes.push({ valor: opcao.valor, elemento: botao });
  });

  atualizarDestaque();
  return caixa;
}

// ---------- Aba Catálogo ----------

const catalogo = {
  montado: false,        // a tela já foi criada?
  opcoesCarregadas: false,
  todosServicoIds: [],
  pagina: 0,
  totalPaginas: 0,
  numeroDaBusca: 0,      // sobe a cada nova lista; resposta antiga é descartada
  temporizador: null,    // espera de 400 ms da busca
  campoBusca: null,
  selectServico: null,
  selectGenero: null,
  nota: null,
  mensagem: null,
  grade: null,
  botaoMais: null
};

function criarOpcao(valor, texto) {
  const opcao = document.createElement('option');
  opcao.value = valor;
  opcao.textContent = texto;
  return opcao;
}

// Cria os campos da aba (uma vez só).
function montarTelaCatalogo() {
  const secao = document.getElementById('aba-catalogo');
  secao.textContent = '';

  const filtros = document.createElement('div');
  filtros.className = 'filtros';

  catalogo.campoBusca = document.createElement('input');
  catalogo.campoBusca.type = 'search';
  catalogo.campoBusca.placeholder = 'Buscar filme...';
  catalogo.selectServico = document.createElement('select');
  catalogo.selectGenero = document.createElement('select');
  filtros.append(catalogo.campoBusca, catalogo.selectServico, catalogo.selectGenero);
  secao.appendChild(filtros);

  catalogo.nota = document.createElement('p');
  catalogo.nota.className = 'nota-filtros';
  catalogo.nota.textContent = 'Filtros valem só sem busca';
  catalogo.nota.hidden = true;
  secao.appendChild(catalogo.nota);

  catalogo.mensagem = document.createElement('div');
  secao.appendChild(catalogo.mensagem);

  catalogo.grade = document.createElement('div');
  catalogo.grade.className = 'grade';
  secao.appendChild(catalogo.grade);

  catalogo.botaoMais = document.createElement('button');
  catalogo.botaoMais.className = 'botao carregar-mais';
  catalogo.botaoMais.textContent = 'Carregar mais';
  catalogo.botaoMais.hidden = true;
  secao.appendChild(catalogo.botaoMais);

  catalogo.campoBusca.addEventListener('input', function () {
    const temBusca = catalogo.campoBusca.value.trim() !== '';
    catalogo.selectServico.disabled = temBusca;
    catalogo.selectGenero.disabled = temBusca;
    catalogo.nota.hidden = !temBusca;
    clearTimeout(catalogo.temporizador);
    catalogo.temporizador = setTimeout(function () { carregarCatalogo(true); }, 400);
  });
  catalogo.selectServico.addEventListener('change', function () { carregarCatalogo(true); });
  catalogo.selectGenero.addEventListener('change', function () { carregarCatalogo(true); });
  catalogo.botaoMais.addEventListener('click', function () { carregarCatalogo(false); });

  catalogo.montado = true;
}

// Carrega uma página de filmes. recomecar = true limpa a lista e volta à página 1.
async function carregarCatalogo(recomecar) {
  const numero = ++catalogo.numeroDaBusca;
  if (recomecar) {
    catalogo.pagina = 0;
    catalogo.grade.textContent = '';
  }
  catalogo.mensagem.textContent = '';
  catalogo.botaoMais.hidden = true;

  const texto = catalogo.campoBusca.value.trim();
  const proxima = catalogo.pagina + 1;
  try {
    let resultado;
    if (texto) {
      resultado = await buscarFilmes(texto, proxima);
    } else {
      const escolhido = Number(catalogo.selectServico.value);
      resultado = await descobrirFilmes({
        servicoIds: escolhido ? [escolhido] : catalogo.todosServicoIds,
        generoId: catalogo.selectGenero.value || null,
        pagina: proxima
      });
    }
    if (numero !== catalogo.numeroDaBusca) return; // chegou atrasada: descarta

    catalogo.pagina = proxima;
    catalogo.totalPaginas = resultado.totalPaginas;
    const cartoes = resultado.filmes.map(criarCartaoFilme);
    cartoes.forEach(function (cartao) { catalogo.grade.appendChild(cartao); });
    catalogo.botaoMais.hidden = catalogo.pagina >= catalogo.totalPaginas;
    if (catalogo.grade.children.length === 0) {
      catalogo.mensagem.textContent = 'Nenhum filme encontrado.';
    }
    await preencherServicosDosCartoes(cartoes);
  } catch (erro) {
    if (numero !== catalogo.numeroDaBusca) return;
    mostrarErro(catalogo.mensagem, erro, function () { carregarCatalogo(recomecar); });
  }
}

// Abre o catálogo: preenche os selects e lista os filmes populares.
async function iniciarCatalogo() {
  if (!catalogo.montado) montarTelaCatalogo();
  catalogo.mensagem.textContent = '';
  try {
    if (!catalogo.opcoesCarregadas) {
      const dados = await Promise.all([obterServicos(), obterGeneros()]);
      catalogo.todosServicoIds = dados[0].map(function (s) { return s.id; });
      catalogo.selectServico.appendChild(criarOpcao('', 'Todos os serviços'));
      dados[0].forEach(function (s) { catalogo.selectServico.appendChild(criarOpcao(s.id, s.nome)); });
      catalogo.selectGenero.appendChild(criarOpcao('', 'Todos os gêneros'));
      dados[1].forEach(function (g) { catalogo.selectGenero.appendChild(criarOpcao(g.id, g.name)); });
      catalogo.opcoesCarregadas = true;
    }
  } catch (erro) {
    mostrarErro(catalogo.mensagem, erro, iniciarCatalogo);
    return;
  }
  await carregarCatalogo(true);
}
