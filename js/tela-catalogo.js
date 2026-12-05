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
    catalogo.botaoMais.hidden = true; // o botão antigo não vale mais para a nova busca
    catalogo.numeroDaBusca++; // respostas ainda a caminho da busca antiga são descartadas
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
