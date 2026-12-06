// Acesso à API do TMDB (filmes) e cache no localStorage.

const URL_API = 'https://api.themoviedb.org/3';
const URL_IMAGEM = 'https://image.tmdb.org/t/p/';
const VALIDADE_CACHE_MS = 86400000; // 24 horas

// Monta o endereço de uma imagem. Sem caminho, devolve null.
function urlImagem(caminho, tamanho = 'w342') {
  if (!caminho) return null;
  return URL_IMAGEM + tamanho + caminho;
}

// ---------- Cache ----------

// Lê um valor do cache. Vencido, corrompido ou ausente → null.
function lerCache(chave, agora = Date.now()) {
  try {
    const texto = localStorage.getItem('cache:' + chave);
    if (texto === null) return null;
    const guardado = JSON.parse(texto);
    if (!guardado || typeof guardado.salvoEm !== 'number') return null;
    if (agora - guardado.salvoEm > VALIDADE_CACHE_MS) return null;
    return guardado.valor;
  } catch (erro) {
    return null;
  }
}

// Guarda um valor no cache com a hora em que foi salvo.
function salvarCache(chave, valor, agora = Date.now()) {
  try {
    localStorage.setItem('cache:' + chave, JSON.stringify({ salvoEm: agora, valor: valor }));
  } catch (erro) {
    // Sem espaço no navegador: apaga todo o cache (ele se refaz sozinho) e tenta uma vez mais.
    try {
      listarChavesDoCache().forEach(function (nome) { localStorage.removeItem(nome); });
      localStorage.setItem('cache:' + chave, JSON.stringify({ salvoEm: agora, valor: valor }));
    } catch (erro2) {
      // Ainda sem espaço: tudo bem, só não guarda no cache.
    }
  }
}

// Lista os nomes de tudo que está no localStorage e começa com "cache:".
function listarChavesDoCache() {
  const nomes = [];
  for (let i = 0; i < localStorage.length; i++) {
    const nome = localStorage.key(i);
    if (nome && nome.indexOf('cache:') === 0) nomes.push(nome);
  }
  return nomes;
}

// Apaga do localStorage as entradas de cache vencidas ou corrompidas.
// Não mexe em "meusFilmes" nem em nada que não comece com "cache:".
function limparCacheVencido(agora = Date.now()) {
  listarChavesDoCache().forEach(function (nome) {
    let valido = false;
    try {
      const guardado = JSON.parse(localStorage.getItem(nome));
      valido = !!guardado && typeof guardado.salvoEm === 'number' &&
        agora - guardado.salvoEm <= VALIDADE_CACHE_MS;
    } catch (erro) {
      valido = false;
    }
    if (!valido) localStorage.removeItem(nome);
  });
}

// ---------- Ajudantes ----------

// "Em streaming" = tem item em flatrate, free ou ads (aluguel e compra não contam).
function estaEmStreaming(provedoresBR) {
  if (!provedoresBR) return false;
  return ['flatrate', 'free', 'ads'].some(function (tipo) {
    return Array.isArray(provedoresBR[tipo]) && provedoresBR[tipo].length > 0;
  });
}

// Lista os serviços de streaming de um filme, sem repetir.
function servicosDe(provedoresBR) {
  const servicos = [];
  const vistos = [];
  if (!provedoresBR) return servicos;
  ['flatrate', 'free', 'ads'].forEach(function (tipo) {
    (provedoresBR[tipo] || []).forEach(function (p) {
      if (vistos.includes(p.provider_id)) return;
      vistos.push(p.provider_id);
      servicos.push({ id: p.provider_id, nome: p.provider_name, logo: urlImagem(p.logo_path, 'w92') });
    });
  });
  return servicos;
}

// Roda fn em cada item, `tamanho` por vez, mantendo a ordem do resultado.
async function emLotes(itens, tamanho, fn) {
  const resultados = [];
  for (let i = 0; i < itens.length; i += tamanho) {
    const lote = itens.slice(i, i + tamanho);
    const feitos = await Promise.all(lote.map(fn));
    feitos.forEach(function (r) { resultados.push(r); });
  }
  return resultados;
}

// ---------- Chamadas ao TMDB ----------

class ErroTmdb extends Error {
  // tipo: 'semChave' | 'chaveInvalida' | 'rede' | 'outro'
  constructor(tipo, mensagem) {
    super(mensagem);
    this.tipo = tipo;
  }
}

// Faz uma chamada ao TMDB e devolve o JSON da resposta.
async function chamarTmdb(caminho, parametros = {}) {
  if (typeof CONFIG === 'undefined' || !CONFIG.TMDB_CHAVE || CONFIG.TMDB_CHAVE === 'COLE_SUA_CHAVE_AQUI') {
    throw new ErroTmdb('semChave', 'Chave do TMDB não configurada.');
  }

  const todos = Object.assign({ api_key: CONFIG.TMDB_CHAVE, language: 'pt-BR' }, parametros);
  const partes = Object.keys(todos).map(function (nome) {
    return encodeURIComponent(nome) + '=' + encodeURIComponent(todos[nome]);
  });
  const url = URL_API + caminho + '?' + partes.join('&');

  let resposta;
  try {
    resposta = await fetch(url);
  } catch (erro) {
    throw new ErroTmdb('rede', 'Sem conexão com o TMDB.');
  }
  if (resposta.status === 401) throw new ErroTmdb('chaveInvalida', 'Chave do TMDB inválida.');
  if (!resposta.ok) throw new ErroTmdb('outro', 'Erro do TMDB (status ' + resposta.status + ').');
  try {
    return await resposta.json();
  } catch (erro) {
    throw new ErroTmdb('outro', 'Resposta inválida do TMDB.');
  }
}

// Lista de gêneros: [{ id, name }]
async function obterGeneros() {
  const dados = await chamarTmdb('/genre/movie/list');
  return dados.genres;
}

// Serviços de streaming do Brasil: [{ id, nome, logo }], mais populares primeiro.
async function obterServicos() {
  const dados = await chamarTmdb('/watch/providers/movie', { watch_region: 'BR' });
  const prioridade = function (p) {
    const valor = p.display_priorities && p.display_priorities.BR;
    return valor === undefined ? Infinity : valor;
  };
  return dados.results
    .slice()
    .sort(function (a, b) {
      const pa = prioridade(a);
      const pb = prioridade(b);
      return pa === pb ? 0 : (pa < pb ? -1 : 1);
    })
    .map(function (p) {
      return { id: p.provider_id, nome: p.provider_name, logo: urlImagem(p.logo_path, 'w92') };
    });
}

// Filmes disponíveis em streaming no Brasil nos serviços escolhidos.
async function descobrirFilmes({ servicoIds, generoId, pagina }) {
  const parametros = {
    watch_region: 'BR',
    with_watch_monetization_types: 'flatrate|free|ads',
    with_watch_providers: servicoIds.join('|'),
    sort_by: 'popularity.desc',
    page: pagina
  };
  if (generoId) parametros.with_genres = generoId;
  const dados = await chamarTmdb('/discover/movie', parametros);
  return { filmes: dados.results, totalPaginas: Math.min(dados.total_pages, 500) };
}

// Filmes mais populares no streaming do Brasil hoje (com cache de 24h).
// Usado no destaque do topo e no Top 10.
// Com { soNotaAlta: true }, pede à API só filmes com nota e votos mínimos e
// ainda confere a regra da nota 8+; esse modo tem cache próprio.
async function obterEmAlta({ soNotaAlta } = {}) {
  const chave = soNotaAlta ? 'emAlta:nota8' : 'emAlta';
  const guardado = lerCache(chave);
  if (guardado !== null) return guardado;
  const parametros = {
    watch_region: 'BR',
    with_watch_monetization_types: 'flatrate|free|ads',
    sort_by: 'popularity.desc',
    page: 1
  };
  if (soNotaAlta) {
    parametros['vote_average.gte'] = NOTA_MINIMA;
    parametros['vote_count.gte'] = VOTOS_MINIMOS;
  }
  const dados = await chamarTmdb('/discover/movie', parametros);
  // Guarda só os campos que a tela usa.
  let filmes = dados.results.map(function (f) {
    return {
      id: f.id,
      title: f.title,
      overview: f.overview,
      poster_path: f.poster_path,
      backdrop_path: f.backdrop_path,
      release_date: f.release_date,
      vote_average: f.vote_average,
      vote_count: f.vote_count
    };
  });
  if (soNotaAlta) filmes = filmes.filter(passaNoFiltroNota);
  salvarCache(chave, filmes);
  return filmes;
}

// Busca filmes pelo texto digitado.
async function buscarFilmes(texto, pagina) {
  const dados = await chamarTmdb('/search/movie', { query: texto, page: pagina });
  return { filmes: dados.results, totalPaginas: Math.min(dados.total_pages, 500) };
}

// Detalhes de um filme (já com onde assistir em watch/providers).
function obterDetalhe(id) {
  return chamarTmdb('/movie/' + id, { append_to_response: 'watch/providers' });
}

// Filmes recomendados (com cache de 24h).
async function obterRecomendacoes(id) {
  const chave = 'recomendacoes:' + id;
  const guardado = lerCache(chave);
  if (guardado !== null) return guardado;
  const dados = await chamarTmdb('/movie/' + id + '/recommendations', { page: 1 });
  salvarCache(chave, dados.results);
  return dados.results;
}

// Onde assistir no Brasil (com cache de 24h). Sem dados → null.
async function obterOndeAssistir(id) {
  const chave = 'onde:' + id;
  // Guardamos { br: ... } para poder lembrar também "sem dados no Brasil" (null).
  const guardado = lerCache(chave);
  if (guardado !== null) return guardado.br;
  const dados = await chamarTmdb('/movie/' + id + '/watch/providers');
  const bruto = (dados.results && dados.results.BR) || null;
  // Guarda só o que o app usa (streaming), com os campos que aparecem na tela.
  let brasil = null;
  if (bruto) {
    brasil = {};
    ['flatrate', 'free', 'ads'].forEach(function (tipo) {
      brasil[tipo] = (bruto[tipo] || []).map(function (p) {
        return { provider_id: p.provider_id, provider_name: p.provider_name, logo_path: p.logo_path };
      });
    });
  }
  salvarCache(chave, { br: brasil });
  return brasil;
}
