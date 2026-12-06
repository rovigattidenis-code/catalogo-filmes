// Guarda a lista "Meus filmes" no localStorage do navegador.
var CHAVE_MEUS_FILMES = 'meusFilmes';

// Lê a lista salva. Se não existir ou estiver quebrada, devolve lista vazia.
function lerMeusFilmes() {
  try {
    var lista = JSON.parse(localStorage.getItem(CHAVE_MEUS_FILMES));
    if (!Array.isArray(lista)) return [];
    // Ignora itens quebrados (null, número, texto...).
    return lista.filter(function (f) { return f && typeof f === 'object'; });
  } catch (erro) {
    return [];
  }
}

// Diz se o último salvamento (marcarFilme/desmarcarFilme) deu certo.
var salvouMeusFilmes = true;

// Salva a lista. Devolve true se deu certo, false se o navegador está sem espaço.
function salvarMeusFilmes(lista) {
  try {
    localStorage.setItem(CHAVE_MEUS_FILMES, JSON.stringify(lista));
    return true;
  } catch (erro) {
    return false;
  }
}

// Mostra o aviso de armazenamento cheio. Devolve true se o aviso foi mostrado.
function avisarSeNaoSalvou(salvou) {
  if (salvou) return false;
  alert('Não foi possível salvar. O armazenamento do navegador está cheio.');
  return true;
}

// Marca um filme como 'gostei' ou 'naoGostei'. Troca a marcação anterior do mesmo filme.
function marcarFilme(filme, avaliacao, agora) {
  if (agora === undefined) agora = new Date().toISOString();
  var lista = lerMeusFilmes().filter(function (f) { return f.id !== filme.id; });
  lista.push({
    id: filme.id,
    titulo: filme.titulo,
    poster: filme.poster,
    ano: filme.ano,
    avaliacao: avaliacao,
    data: agora
  });
  salvouMeusFilmes = salvarMeusFilmes(lista);
  return lista;
}

function desmarcarFilme(id) {
  var lista = lerMeusFilmes().filter(function (f) { return f.id !== id; });
  salvouMeusFilmes = salvarMeusFilmes(lista);
  return lista;
}

// Devolve 'gostei', 'naoGostei' ou null se o filme não foi marcado.
function avaliacaoDe(id) {
  var achado = lerMeusFilmes().find(function (f) { return f.id === id; });
  return achado ? achado.avaliacao : null;
}

// Confere se os dados (por exemplo de um arquivo importado) são uma lista correta.
function listaEhValida(dados) {
  if (!Array.isArray(dados)) return false;
  return dados.every(function (f) {
    return f !== null && typeof f === 'object' &&
      typeof f.id === 'number' &&
      typeof f.titulo === 'string' &&
      (f.poster === null || typeof f.poster === 'string') &&
      typeof f.ano === 'string' &&
      (f.avaliacao === 'gostei' || f.avaliacao === 'naoGostei') &&
      typeof f.data === 'string';
  });
}

// Junta duas listas. Se o mesmo filme está nas duas, vence a marcação mais recente.
function juntarListas(atual, importada) {
  var resultado = atual.slice();
  importada.forEach(function (novo) {
    var posicao = resultado.findIndex(function (f) { return f.id === novo.id; });
    if (posicao === -1) {
      resultado.push(novo);
    } else if (novo.data > resultado[posicao].data) {
      resultado[posicao] = novo;
    }
  });
  return resultado;
}

function textoParaExportar(lista) {
  return JSON.stringify(lista, null, 2);
}

// Lê a escolha do filtro "Só nota 8+". Só o texto '1' significa ligado.
function lerFiltroNota() {
  try {
    return localStorage.getItem('filtroNota8') === '1';
  } catch (erro) {
    return false;
  }
}

// Guarda a escolha do filtro. Devolve true se deu certo.
function salvarFiltroNota(ligado) {
  try {
    localStorage.setItem('filtroNota8', ligado ? '1' : '0');
    return true;
  } catch (erro) {
    return false;
  }
}
