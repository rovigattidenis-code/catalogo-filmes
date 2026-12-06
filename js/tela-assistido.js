// ---------- Aba Assistido ----------

const telaAssistido = {
  montado: false,
  barra: null,       // botões Exportar / Importar / Baixar lista antiga
  mensagem: null,    // avisos da importação (continua lá quando a lista se redesenha)
  secoes: null,      // onde ficam as seções de filmes (ou o aviso de login/carregando/erro)
  campoArquivo: null
};

// Cria um botão pequeno do cartão. O clique não abre o detalhe.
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

// Cria o cartão de um filme assistido, com os botões "Trocar", "Remover" e ❤️.
function criarCartaoAssistido(item) {
  // Converte para o formato do TMDB que o cartão do catálogo espera.
  const cartao = criarCartaoFilme({
    id: item.id,
    title: item.titulo,
    poster_path: item.poster,
    release_date: item.ano
  });

  const botoes = document.createElement('div');
  botoes.className = 'acoes-cartao';

  const trocar = criarBotaoDoCartao('Trocar', function () {
    mudarFilme(item, item.avaliacao === 'gostei' ? 'naoGostei' : 'gostei');
  });
  // Clicar de novo na avaliação que já está marcada tira o filme da lista.
  const remover = criarBotaoDoCartao('Remover', function () {
    mudarFilme(item, item.avaliacao);
  });
  const favorito = criarBotaoDoCartao('❤️', function () {
    mudarFilme(item, 'favorito');
  });
  favorito.setAttribute('aria-label', 'Favorito');
  favorito.setAttribute('aria-pressed', String(item.favorito));
  favorito.classList.toggle('ativo', item.favorito);

  botoes.append(trocar, remover, favorito);
  // Enter/espaço nos botões não devem abrir o detalhe (o cartão escuta o teclado).
  botoes.addEventListener('keydown', function (evento) { evento.stopPropagation(); });
  cartao.appendChild(botoes);
  return cartao;
}

// Cria uma seção ("👍 Gostei (n)") com a grade de cartões.
function criarSecaoAssistido(titulo, itens) {
  const secao = document.createElement('div');
  const cabecalho = document.createElement('h2');
  cabecalho.textContent = titulo + ' (' + itens.length + ')';
  secao.appendChild(cabecalho);

  const grade = document.createElement('div');
  grade.className = 'grade';
  itens.forEach(function (item) { grade.appendChild(criarCartaoAssistido(item)); });
  secao.appendChild(grade);
  return secao;
}

// Escreve um texto simples no lugar das seções.
function mostrarTextoNoAssistido(texto) {
  const paragrafo = document.createElement('p');
  paragrafo.textContent = texto;
  telaAssistido.secoes.appendChild(paragrafo);
}

// Desenha a aba de acordo com o estado da lista.
function renderizarAssistido() {
  if (!telaAssistido.montado) montarTelaAssistido();
  desenharBarraAssistido();
  telaAssistido.secoes.textContent = '';
  const estado = minhaLista.estado;

  if (estado === 'semLogin') {
    telaAssistido.mensagem.textContent = '';
    mostrarTextoNoAssistido('Entre para ver sua lista');
    const entrar = document.createElement('button');
    entrar.className = 'botao botao-primario';
    entrar.textContent = 'Entrar';
    entrar.addEventListener('click', function () { abrirLogin(); });
    telaAssistido.secoes.appendChild(entrar);
    return;
  }
  if (estado === 'carregando') {
    mostrarTextoNoAssistido('Carregando sua lista…');
    return;
  }
  if (estado === 'erro') {
    mostrarErroDaLista(telaAssistido.secoes);
    return;
  }

  const grupos = separarAssistidos(lerMeusFilmes());
  if (grupos.favoritos.length + grupos.gostei.length + grupos.naoGostei.length === 0) {
    mostrarTextoNoAssistido('Nenhum filme assistido ainda.');
    return;
  }
  telaAssistido.secoes.appendChild(criarSecaoAssistido('❤️ Favoritos', grupos.favoritos));
  telaAssistido.secoes.appendChild(criarSecaoAssistido('👍 Gostei', grupos.gostei));
  telaAssistido.secoes.appendChild(criarSecaoAssistido('👎 Não gostei', grupos.naoGostei));
}

// Baixa um texto como arquivo .json.
function baixarArquivo(texto, nomeDoArquivo) {
  const blob = new Blob([texto], { type: 'application/json' });
  const endereco = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = endereco;
  link.download = nomeDoArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Espera um pouco: revogar na hora pode cancelar o download.
  setTimeout(function () { URL.revokeObjectURL(endereco); }, 1000);
}

// Lê o arquivo escolhido, junta com a lista atual e grava no Supabase.
function importarArquivo(arquivo) {
  const leitor = new FileReader();
  leitor.onload = async function () {
    let dados = null;
    try {
      dados = JSON.parse(leitor.result);
    } catch (erro) {
      dados = null;
    }
    if (dados === null || !listaEhValida(dados)) {
      telaAssistido.mensagem.textContent = 'Arquivo inválido. Sua lista não foi alterada.';
      return;
    }
    const atual = lerMeusFilmes();
    const importada = normalizarImportada(dados);
    const total = juntarListas(atual, importada).length;
    const mensagemFinal = 'Lista importada: ' + total + ' filmes no total.';
    // Só manda os filmes que ganham da lista atual. Os outros não são reenviados,
    // para não trocar no Supabase uma marcação mais nova (feita em outro aparelho)
    // por uma cópia velha que está na memória desta aba.
    const mudam = itensQueMudam(atual, importada);
    if (mudam.length === 0) {
      telaAssistido.mensagem.textContent = mensagemFinal;
      return;
    }
    const salvou = await importarItens(mudam);
    if (!salvou) {
      telaAssistido.mensagem.textContent = 'Não foi possível salvar. Verifique sua internet.';
      return;
    }
    // Busca de novo para mostrar exatamente o que ficou no Supabase.
    await carregarMinhaLista();
    if (minhaLista.estado === 'pronta') {
      telaAssistido.mensagem.textContent = mensagemFinal;
    }
  };
  leitor.onerror = function () {
    telaAssistido.mensagem.textContent = 'Arquivo inválido. Sua lista não foi alterada.';
  };
  leitor.readAsText(arquivo);
}

// Redesenha a barra de botões. Exportar e Importar só aparecem com a lista pronta.
function desenharBarraAssistido() {
  const barra = telaAssistido.barra;
  barra.textContent = '';

  if (minhaLista.estado === 'pronta') {
    const exportar = document.createElement('button');
    exportar.className = 'botao';
    exportar.textContent = 'Exportar minha lista';
    exportar.addEventListener('click', function () {
      baixarArquivo(textoParaExportar(lerMeusFilmes()), 'meus-filmes.json');
    });

    const importar = document.createElement('button');
    importar.className = 'botao';
    importar.textContent = 'Importar lista';
    importar.disabled = minhaLista.gravando;
    importar.dataset.desligaAoGravar = 'sim';
    importar.addEventListener('click', function () { telaAssistido.campoArquivo.click(); });
    barra.append(exportar, importar);
  }

  // A lista antiga deste navegador (de antes do login) pode ser baixada e importada.
  const antiga = lerListaAntiga();
  if (antiga.length > 0) {
    const baixarAntiga = document.createElement('button');
    baixarAntiga.className = 'botao';
    baixarAntiga.textContent = 'Baixar lista antiga deste navegador';
    baixarAntiga.addEventListener('click', function () {
      baixarArquivo(textoParaExportar(antiga), 'meus-filmes-antigo.json');
    });
    barra.appendChild(baixarAntiga);
  }
}

// Cria os espaços da aba (uma vez só).
function montarTelaAssistido() {
  const secao = document.getElementById('aba-assistido');
  secao.textContent = '';

  telaAssistido.barra = document.createElement('div');
  telaAssistido.barra.className = 'filtros';
  secao.appendChild(telaAssistido.barra);

  // O campo de arquivo fica fora da barra, que é redesenhada.
  telaAssistido.campoArquivo = document.createElement('input');
  telaAssistido.campoArquivo.type = 'file';
  telaAssistido.campoArquivo.accept = '.json';
  telaAssistido.campoArquivo.hidden = true;
  telaAssistido.campoArquivo.addEventListener('change', function () {
    const arquivo = telaAssistido.campoArquivo.files[0];
    if (arquivo) importarArquivo(arquivo);
    telaAssistido.campoArquivo.value = ''; // permite importar o mesmo arquivo de novo
  });
  secao.appendChild(telaAssistido.campoArquivo);

  telaAssistido.mensagem = document.createElement('p');
  telaAssistido.mensagem.className = 'nota-filtros';
  secao.appendChild(telaAssistido.mensagem);

  telaAssistido.secoes = document.createElement('div');
  secao.appendChild(telaAssistido.secoes);

  telaAssistido.montado = true;
}

// Quando a lista ou o estado muda (aqui ou no detalhe), redesenha a aba.
document.addEventListener('meusFilmesMudou', renderizarAssistido);
document.addEventListener('estadoDaListaMudou', function (evento) {
  if (evento.detail && evento.detail.soGravando) {
    // Só começou/terminou uma gravação: liga ou desliga os botões, sem redesenhar tudo.
    if (!telaAssistido.montado) return;
    document.querySelectorAll('#aba-assistido button').forEach(function (botao) {
      if (botao.dataset.desligaAoGravar) {
        botao.disabled = minhaLista.gravando;
      }
    });
    return;
  }
  renderizarAssistido();
});
