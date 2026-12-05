// ---------- Aba Meus filmes ----------

const telaMeus = {
  montado: false,
  mensagem: null,    // avisos da importação
  secoes: null,      // onde ficam as duas listas
  campoArquivo: null
};

// Cria o cartão de um filme marcado, com os botões "Trocar" e "Remover".
function criarCartaoMeuFilme(filme) {
  // Converte para o formato do TMDB que o cartão do catálogo espera.
  const cartao = criarCartaoFilme({
    id: filme.id,
    title: filme.titulo,
    poster_path: filme.poster,
    release_date: filme.ano
  });

  const botoes = document.createElement('div');
  botoes.className = 'acoes-cartao';

  const trocar = document.createElement('button');
  trocar.className = 'botao';
  trocar.textContent = 'Trocar';
  trocar.addEventListener('click', function (evento) {
    evento.stopPropagation(); // não abre o detalhe
    const nova = filme.avaliacao === 'gostei' ? 'naoGostei' : 'gostei';
    marcarFilme({ id: filme.id, titulo: filme.titulo, poster: filme.poster, ano: filme.ano }, nova);
    avisarSeNaoSalvou(salvouMeusFilmes);
    document.dispatchEvent(new Event('meusFilmesMudou'));
  });

  const remover = document.createElement('button');
  remover.className = 'botao';
  remover.textContent = 'Remover';
  remover.addEventListener('click', function (evento) {
    evento.stopPropagation();
    desmarcarFilme(filme.id);
    avisarSeNaoSalvou(salvouMeusFilmes);
    document.dispatchEvent(new Event('meusFilmesMudou'));
  });

  botoes.append(trocar, remover);
  // Enter/espaço nos botões não devem abrir o detalhe (o cartão escuta o teclado).
  botoes.addEventListener('keydown', function (evento) { evento.stopPropagation(); });
  cartao.appendChild(botoes);
  return cartao;
}

// Cria uma seção ("👍 Gostei (n)") com a grade de cartões.
function criarSecaoMeusFilmes(titulo, filmes) {
  const secao = document.createElement('div');
  const cabecalho = document.createElement('h2');
  cabecalho.textContent = titulo + ' (' + filmes.length + ')';
  secao.appendChild(cabecalho);

  const grade = document.createElement('div');
  grade.className = 'grade';
  filmes.forEach(function (filme) { grade.appendChild(criarCartaoMeuFilme(filme)); });
  secao.appendChild(grade);
  return secao;
}

// Desenha as listas de acordo com o que está salvo.
function renderizarMeusFilmes() {
  if (!telaMeus.montado) montarTelaMeusFilmes();
  const lista = lerMeusFilmes();
  telaMeus.secoes.textContent = '';

  if (lista.length === 0) {
    const vazio = document.createElement('p');
    vazio.textContent = 'Nenhum filme marcado ainda.';
    telaMeus.secoes.appendChild(vazio);
    return;
  }

  const gostei = lista.filter(function (f) { return f.avaliacao === 'gostei'; });
  const naoGostei = lista.filter(function (f) { return f.avaliacao === 'naoGostei'; });
  telaMeus.secoes.appendChild(criarSecaoMeusFilmes('👍 Gostei', gostei));
  telaMeus.secoes.appendChild(criarSecaoMeusFilmes('👎 Não gostei', naoGostei));
}

// Baixa a lista como meus-filmes.json.
function exportarMeusFilmes() {
  const texto = textoParaExportar(lerMeusFilmes());
  const blob = new Blob([texto], { type: 'application/json' });
  const endereco = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = endereco;
  link.download = 'meus-filmes.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Espera um pouco: revogar na hora pode cancelar o download.
  setTimeout(function () { URL.revokeObjectURL(endereco); }, 1000);
}

// Lê o arquivo escolhido e junta com a lista atual.
function importarMeusFilmes(arquivo) {
  const leitor = new FileReader();
  leitor.onload = function () {
    let importada = null;
    try {
      importada = JSON.parse(leitor.result);
    } catch (erro) {
      importada = null;
    }
    if (importada === null || !listaEhValida(importada)) {
      telaMeus.mensagem.textContent = 'Arquivo inválido. Sua lista não foi alterada.';
      return;
    }
    const nova = juntarListas(lerMeusFilmes(), importada);
    if (!salvarMeusFilmes(nova)) {
      telaMeus.mensagem.textContent = 'Não foi possível salvar. O armazenamento do navegador está cheio.';
      avisarSeNaoSalvou(false);
      return;
    }
    telaMeus.mensagem.textContent = 'Lista importada: ' + nova.length + ' filmes no total.';
    document.dispatchEvent(new Event('meusFilmesMudou'));
  };
  leitor.onerror = function () {
    telaMeus.mensagem.textContent = 'Arquivo inválido. Sua lista não foi alterada.';
  };
  leitor.readAsText(arquivo);
}

// Cria os botões e os espaços da aba (uma vez só).
function montarTelaMeusFilmes() {
  const secao = document.getElementById('aba-meus');
  secao.textContent = '';

  const barra = document.createElement('div');
  barra.className = 'filtros';

  const exportar = document.createElement('button');
  exportar.className = 'botao';
  exportar.textContent = 'Exportar minha lista';
  exportar.addEventListener('click', exportarMeusFilmes);

  const importar = document.createElement('button');
  importar.className = 'botao';
  importar.textContent = 'Importar lista';

  telaMeus.campoArquivo = document.createElement('input');
  telaMeus.campoArquivo.type = 'file';
  telaMeus.campoArquivo.accept = '.json';
  telaMeus.campoArquivo.hidden = true;
  importar.addEventListener('click', function () { telaMeus.campoArquivo.click(); });
  telaMeus.campoArquivo.addEventListener('change', function () {
    const arquivo = telaMeus.campoArquivo.files[0];
    if (arquivo) importarMeusFilmes(arquivo);
    telaMeus.campoArquivo.value = ''; // permite importar o mesmo arquivo de novo
  });

  barra.append(exportar, importar, telaMeus.campoArquivo);
  secao.appendChild(barra);

  telaMeus.mensagem = document.createElement('p');
  telaMeus.mensagem.className = 'nota-filtros';
  secao.appendChild(telaMeus.mensagem);

  telaMeus.secoes = document.createElement('div');
  secao.appendChild(telaMeus.secoes);

  telaMeus.montado = true;
}

// Quando algo muda (aqui ou no detalhe), redesenha a lista.
document.addEventListener('meusFilmesMudou', renderizarMeusFilmes);
