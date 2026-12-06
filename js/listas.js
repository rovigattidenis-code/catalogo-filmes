// Regras puras das listas "Quero assistir", "Assistido" e "Favoritos".
// Aqui não tem internet nem tela: só funções que recebem dados e devolvem dados.
//
// Um item da lista tem este formato:
// { id, titulo, poster, ano, status: 'quero'|'assistido', avaliacao: 'gostei'|'naoGostei'|null, favorito, data }

// Aplica o clique de um botão sobre o item atual de um filme (ou null se o filme não tem marca).
// acao: 'quero', 'gostei', 'naoGostei' ou 'favorito'.
// Devolve o novo item, ou null quando a linha deve ser apagada. Não modifica o item recebido.
function aplicarAcao(item, acao, filme, agora) {
  if (agora === undefined) agora = new Date().toISOString();
  var assistido = item !== null && item.status === 'assistido';

  // Favorito só existe em filme assistido. Nos outros casos nada muda.
  if (acao === 'favorito') {
    if (!assistido) return item;
    return montarItem(filme, 'assistido', item.avaliacao, !item.favorito, agora);
  }

  // Clicar de novo no botão que já está ativo tira a marca.
  if (acao === 'quero') {
    if (item !== null && item.status === 'quero') return null;
    return montarItem(filme, 'quero', null, false, agora);
  }

  // 'gostei' ou 'naoGostei'
  if (assistido && item.avaliacao === acao) return null;
  var continuaFavorito = assistido && item.favorito;
  return montarItem(filme, 'assistido', acao, continuaFavorito, agora);
}

// Monta um item novo com as chaves sempre na mesma ordem.
function montarItem(filme, status, avaliacao, favorito, data) {
  return {
    id: filme.id,
    titulo: filme.titulo,
    poster: filme.poster,
    ano: filme.ano,
    status: status,
    avaliacao: avaliacao,
    favorito: favorito,
    data: data
  };
}

// Transforma uma linha da tabela do Supabase em um item da lista.
function itemDaLinha(linha) {
  return montarItem(
    { id: linha.filme_id, titulo: linha.titulo, poster: linha.poster, ano: linha.ano },
    linha.status,
    linha.avaliacao,
    linha.favorito,
    linha.data
  );
}

// Transforma um item da lista em uma linha da tabela do Supabase.
function linhaDoItem(item, userId) {
  return {
    user_id: userId,
    filme_id: item.id,
    titulo: item.titulo,
    poster: item.poster,
    ano: item.ano,
    status: item.status,
    avaliacao: item.avaliacao,
    favorito: item.favorito,
    data: item.data
  };
}

// Confere se os dados (por exemplo de um arquivo importado) são uma lista correta.
// Aceita o formato novo (com status) e o antigo de "Meus filmes" (só com avaliacao).
function listaEhValida(dados) {
  if (!Array.isArray(dados)) return false;
  return dados.every(function (f) {
    if (f === null || typeof f !== 'object') return false;
    var basicoOk = Number.isInteger(f.id) &&
      typeof f.titulo === 'string' &&
      (f.poster === null || typeof f.poster === 'string') &&
      typeof f.ano === 'string' &&
      typeof f.data === 'string' &&
      !isNaN(Date.parse(f.data));
    if (!basicoOk) return false;

    var avaliacaoOk = f.avaliacao === 'gostei' || f.avaliacao === 'naoGostei';
    if (f.status === undefined) return avaliacaoOk; // formato antigo
    if (f.status === 'quero') return f.avaliacao === null && f.favorito === false;
    if (f.status === 'assistido') return avaliacaoOk && typeof f.favorito === 'boolean';
    return false;
  });
}

// Diz se a data "a" é mais recente que a data "b". Compara o instante, não o texto,
// porque '...Z' e '...+00:00' são escritas diferentes da mesma hora.
function ehMaisRecente(a, b) {
  return Date.parse(a) > Date.parse(b);
}

// Deixa uma lista importada no formato novo e com cada filme uma vez só (vence a data mais recente).
function normalizarImportada(dados) {
  var resultado = [];
  dados.forEach(function (f) {
    var item = f.status === undefined
      ? montarItem(f, 'assistido', f.avaliacao, false, f.data)
      : montarItem(f, f.status, f.avaliacao, f.favorito, f.data);
    var posicao = resultado.findIndex(function (x) { return x.id === item.id; });
    if (posicao === -1) {
      resultado.push(item);
    } else if (ehMaisRecente(item.data, resultado[posicao].data)) {
      resultado[posicao] = item;
    }
  });
  return resultado;
}

// Junta duas listas. Se o mesmo filme está nas duas, vence a marcação mais recente.
function juntarListas(atual, importada) {
  var resultado = atual.slice();
  importada.forEach(function (novo) {
    var posicao = resultado.findIndex(function (f) { return f.id === novo.id; });
    if (posicao === -1) {
      resultado.push(novo);
    } else if (ehMaisRecente(novo.data, resultado[posicao].data)) {
      resultado[posicao] = novo;
    }
  });
  return resultado;
}

// Dos itens importados, devolve só os que ganham da lista atual na junção:
// filmes que não estão na lista, ou que estão com uma data mais antiga.
// Na importação só esses vão para o Supabase; os outros ficam como estão lá.
function itensQueMudam(atual, importada) {
  return importada.filter(function (novo) {
    var existente = atual.find(function (f) { return f.id === novo.id; });
    return !existente || ehMaisRecente(novo.data, existente.data);
  });
}

function textoParaExportar(lista) {
  return JSON.stringify(lista, null, 2);
}

// Devolve uma cópia da lista, do mais recente para o mais antigo.
function maisRecentesPrimeiro(lista) {
  return lista.slice().sort(function (a, b) {
    return Date.parse(b.data) - Date.parse(a.data);
  });
}

// Separa os filmes assistidos em três grupos. Favoritos não aparecem em gostei/naoGostei.
function separarAssistidos(lista) {
  var assistidos = maisRecentesPrimeiro(lista.filter(function (f) { return f.status === 'assistido'; }));
  return {
    favoritos: assistidos.filter(function (f) { return f.favorito; }),
    gostei: assistidos.filter(function (f) { return !f.favorito && f.avaliacao === 'gostei'; }),
    naoGostei: assistidos.filter(function (f) { return !f.favorito && f.avaliacao === 'naoGostei'; })
  };
}

// Só os filmes da lista "Quero assistir", do mais recente para o mais antigo.
function filmesQuero(lista) {
  return maisRecentesPrimeiro(lista.filter(function (f) { return f.status === 'quero'; }));
}
