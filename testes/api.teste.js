// Testes de js/api.js. Nenhum teste faz chamada de rede de verdade:
// o fetch é sempre trocado por uma função falsa.

const DIA_EM_MS_API = 86400000;

// Troca o fetch por um falso, roda a função e restaura o original.
async function apiComFetchFalso(falso, funcao) {
  const original = globalThis.fetch;
  globalThis.fetch = falso;
  try {
    await funcao();
  } finally {
    globalThis.fetch = original;
  }
}

// Fetch falso que responde sempre com o mesmo JSON.
function apiFetchQueResponde(json, urls) {
  return async function (url) {
    if (urls) urls.push(url);
    return { ok: true, status: 200, json: async function () { return json; } };
  };
}

// Espera uma promessa falhar e devolve o erro.
async function apiEsperarErro(promessa) {
  try {
    await promessa;
  } catch (erro) {
    return erro;
  }
  throw new Error('esperava um erro, mas deu certo');
}

teste('urlImagem monta o endereço e aceita null', function () {
  igual(urlImagem('/a.jpg'), 'https://image.tmdb.org/t/p/w342/a.jpg');
  igual(urlImagem('/a.jpg', 'w92'), 'https://image.tmdb.org/t/p/w92/a.jpg');
  igual(urlImagem(null), null);
});

teste('cache válido', function () {
  salvarCache('x', 5, 1000);
  igual(lerCache('x', 1000 + DIA_EM_MS_API - 1), 5);
});

teste('cache vencido', function () {
  salvarCache('x', 5, 1000);
  igual(lerCache('x', 1000 + DIA_EM_MS_API + 1), null);
});

teste('cache corrompido', function () {
  localStorage.setItem('cache:y', '{quebrado');
  igual(lerCache('y'), null);
});

teste('cache inexistente devolve null', function () {
  igual(lerCache('nao-existe'), null);
});

teste('estaEmStreaming', function () {
  igual(estaEmStreaming({ flatrate: [{ provider_id: 8 }] }), true);
  igual(estaEmStreaming({ ads: [{ provider_id: 8 }] }), true);
  igual(estaEmStreaming({ free: [{ provider_id: 8 }] }), true);
  igual(estaEmStreaming({ rent: [{ provider_id: 2 }], buy: [{ provider_id: 2 }] }), false);
  igual(estaEmStreaming(undefined), false);
  igual(estaEmStreaming(null), false);
});

teste('servicosDe não repete', function () {
  const netflix = { provider_id: 8, provider_name: 'Netflix', logo_path: '/n.png' };
  const lista = servicosDe({ flatrate: [netflix], ads: [netflix] });
  igual(lista.length, 1);
  igual(lista[0].nome, 'Netflix');
  igual(lista[0].logo, 'https://image.tmdb.org/t/p/w92/n.png');
});

teste('servicosDe ignora aluguel e compra e aceita vazio', function () {
  igual(servicosDe({ rent: [{ provider_id: 2, provider_name: 'X', logo_path: null }] }), []);
  igual(servicosDe(null), []);
});

teste('emLotes mantém a ordem e respeita o tamanho', async function () {
  let ativas = 0;
  let maximo = 0;
  const resultado = await emLotes([1, 2, 3, 4, 5, 6, 7], 5, async function (n) {
    ativas++;
    maximo = Math.max(maximo, ativas);
    await Promise.resolve();
    await Promise.resolve();
    ativas--;
    return n * 2;
  });
  igual(resultado, [2, 4, 6, 8, 10, 12, 14]);
  verdadeiro(maximo <= 5);
  igual(maximo, 5);
});

teste('chamarTmdb sem chave', async function () {
  const chaveOriginal = CONFIG.TMDB_CHAVE;
  CONFIG.TMDB_CHAVE = 'COLE_SUA_CHAVE_AQUI';
  try {
    const erro = await apiEsperarErro(chamarTmdb('/genre/movie/list'));
    igual(erro.tipo, 'semChave');
  } finally {
    CONFIG.TMDB_CHAVE = chaveOriginal;
  }
});

teste('chamarTmdb 401', async function () {
  await apiComFetchFalso(async function () { return { ok: false, status: 401 }; }, async function () {
    const erro = await apiEsperarErro(chamarTmdb('/x'));
    igual(erro.tipo, 'chaveInvalida');
  });
});

teste('chamarTmdb outro status', async function () {
  await apiComFetchFalso(async function () { return { ok: false, status: 500 }; }, async function () {
    const erro = await apiEsperarErro(chamarTmdb('/x'));
    igual(erro.tipo, 'outro');
  });
});

teste('chamarTmdb rede', async function () {
  await apiComFetchFalso(async function () { throw new Error('sem internet'); }, async function () {
    const erro = await apiEsperarErro(chamarTmdb('/x'));
    igual(erro.tipo, 'rede');
  });
});

teste('chamarTmdb monta a URL', async function () {
  const urls = [];
  await apiComFetchFalso(apiFetchQueResponde({}, urls), async function () {
    await chamarTmdb('/search/movie', { query: 'a b', page: 2 });
  });
  igual(urls.length, 1);
  verdadeiro(urls[0].startsWith('https://api.themoviedb.org/3/search/movie?'));
  verdadeiro(urls[0].includes('api_key=teste'));
  verdadeiro(urls[0].includes('language=pt-BR'));
  verdadeiro(urls[0].includes('query=a%20b'));
  verdadeiro(urls[0].includes('page=2'));
});

teste('obterOndeAssistir usa o cache', async function () {
  const urls = [];
  const json = { results: { BR: { flatrate: [{ provider_id: 8 }] } } };
  await apiComFetchFalso(apiFetchQueResponde(json, urls), async function () {
    const a = await obterOndeAssistir(4242);
    const b = await obterOndeAssistir(4242);
    igual(urls.length, 1);
    const esperado = { flatrate: [{ provider_id: 8 }], free: [], ads: [] };
    igual(a, esperado);
    igual(b, esperado);
  });
});

teste('obterOndeAssistir devolve null sem BR', async function () {
  await apiComFetchFalso(apiFetchQueResponde({ results: {} }), async function () {
    igual(await obterOndeAssistir(4343), null);
  });
});

teste('obterRecomendacoes usa o cache', async function () {
  const urls = [];
  await apiComFetchFalso(apiFetchQueResponde({ results: [{ id: 1 }] }, urls), async function () {
    igual(await obterRecomendacoes(77), [{ id: 1 }]);
    igual(await obterRecomendacoes(77), [{ id: 1 }]);
    igual(urls.length, 1);
  });
});

teste('obterGeneros devolve a lista', async function () {
  await apiComFetchFalso(apiFetchQueResponde({ genres: [{ id: 28, name: 'Ação' }] }), async function () {
    igual(await obterGeneros(), [{ id: 28, name: 'Ação' }]);
  });
});

teste('obterServicos ordena por prioridade em BR e põe sem prioridade no fim', async function () {
  const json = { results: [
    { provider_id: 1, provider_name: 'C', logo_path: null, display_priorities: { BR: 9 } },
    { provider_id: 2, provider_name: 'Sem', logo_path: '/s.png', display_priorities: {} },
    { provider_id: 3, provider_name: 'A', logo_path: '/a.png', display_priorities: { BR: 1 } }
  ] };
  await apiComFetchFalso(apiFetchQueResponde(json), async function () {
    const lista = await obterServicos();
    igual(lista.map(function (s) { return s.id; }), [3, 1, 2]);
    igual(lista[0], { id: 3, nome: 'A', logo: 'https://image.tmdb.org/t/p/w92/a.png' });
    igual(lista[1].logo, null);
  });
});

teste('descobrirFilmes monta a busca e limita as páginas a 500', async function () {
  const urls = [];
  const json = { results: [{ id: 1 }], total_pages: 9999 };
  await apiComFetchFalso(apiFetchQueResponde(json, urls), async function () {
    const r = await descobrirFilmes({ servicoIds: [8, 9], generoId: 28, pagina: 3 });
    igual(r, { filmes: [{ id: 1 }], totalPaginas: 500 });
  });
  const url = urls[0];
  verdadeiro(url.includes('/discover/movie?'));
  verdadeiro(url.includes('watch_region=BR'));
  verdadeiro(url.includes('with_watch_monetization_types=flatrate%7Cfree%7Cads'));
  verdadeiro(url.includes('with_watch_providers=8%7C9'));
  verdadeiro(url.includes('with_genres=28'));
  verdadeiro(url.includes('sort_by=popularity.desc'));
  verdadeiro(url.includes('page=3'));
});

teste('descobrirFilmes sem gênero não manda with_genres', async function () {
  const urls = [];
  await apiComFetchFalso(apiFetchQueResponde({ results: [], total_pages: 2 }, urls), async function () {
    const r = await descobrirFilmes({ servicoIds: [8], generoId: null, pagina: 1 });
    igual(r.totalPaginas, 2);
  });
  verdadeiro(!urls[0].includes('with_genres'));
});

teste('buscarFilmes só manda idioma, sem region', async function () {
  const urls = [];
  await apiComFetchFalso(apiFetchQueResponde({ results: [{ id: 5 }], total_pages: 1 }, urls), async function () {
    igual(await buscarFilmes('matrix', 1), { filmes: [{ id: 5 }], totalPaginas: 1 });
  });
  verdadeiro(urls[0].includes('/search/movie?'));
  verdadeiro(!urls[0].includes('region='));
  verdadeiro(urls[0].includes('query=matrix'));
});

teste('obterDetalhe pede watch/providers junto', async function () {
  const urls = [];
  await apiComFetchFalso(apiFetchQueResponde({ id: 10 }, urls), async function () {
    igual(await obterDetalhe(10), { id: 10 });
  });
  verdadeiro(urls[0].includes('/movie/10?'));
  verdadeiro(urls[0].includes('append_to_response=watch%2Fproviders'));
});

teste('obterOndeAssistir guarda no cache também quando não há BR', async function () {
  const urls = [];
  await apiComFetchFalso(apiFetchQueResponde({ results: {} }, urls), async function () {
    igual(await obterOndeAssistir(4444), null);
    igual(await obterOndeAssistir(4444), null);
    igual(urls.length, 1);
  });
});

teste('cache sem salvoEm numérico é inválido', function () {
  localStorage.setItem('cache:z', JSON.stringify({ valor: 1 }));
  igual(lerCache('z'), null);
});

teste('chamarTmdb com JSON quebrado dá erro outro', async function () {
  const falso = async function () { return { ok: true, status: 200, json: async function () { throw new Error('x'); } }; };
  await apiComFetchFalso(falso, async function () {
    const erro = await apiEsperarErro(chamarTmdb('/x'));
    igual(erro.tipo, 'outro');
  });
});

teste('obterOndeAssistir guarda no cache só flatrate, free e ads', async function () {
  localStorage.clear();
  const json = { results: { BR: {
    link: 'https://exemplo', rent: [{ provider_id: 1 }], buy: [{ provider_id: 2 }],
    flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/n.jpg', display_priority: 3 }]
  } } };
  await apiComFetchFalso(apiFetchQueResponde(json), async function () {
    await obterOndeAssistir(5151);
  });
  const guardado = JSON.parse(localStorage.getItem('cache:onde:5151')).valor;
  igual(guardado, { br: {
    flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/n.jpg' }],
    free: [],
    ads: []
  } });
});

teste('limparCacheVencido remove vencidos e corrompidos, mantém válidos e meusFilmes', function () {
  localStorage.clear();
  const agora = 10 * DIA_EM_MS_API;
  salvarCache('novo', 1, agora - 1000);
  salvarCache('velho', 2, agora - 2 * DIA_EM_MS_API);
  localStorage.setItem('cache:quebrado', '{quebrado');
  localStorage.setItem('cache:semData', JSON.stringify({ valor: 1 }));
  localStorage.setItem('meusFilmes', '[]');
  limparCacheVencido(agora);
  igual(lerCache('novo', agora), 1);
  igual(localStorage.getItem('cache:velho'), null);
  igual(localStorage.getItem('cache:quebrado'), null);
  igual(localStorage.getItem('cache:semData'), null);
  igual(localStorage.getItem('meusFilmes'), '[]');
});

teste('salvarCache sem espaço limpa o cache e tenta de novo, sem lançar erro', function () {
  localStorage.clear();
  localStorage.setItem('cache:antigo', '{}');
  localStorage.setItem('meusFilmes', '[]');
  const original = localStorage.setItem;
  let tentativas = 0;
  localStorage.setItem = function (chave, valor) {
    tentativas++;
    if (tentativas === 1) throw new Error('cheio');
    return original.call(localStorage, chave, valor);
  };
  try {
    salvarCache('x', 7);
  } finally {
    localStorage.setItem = original;
  }
  igual(lerCache('x'), 7);
  igual(localStorage.getItem('cache:antigo'), null);
  igual(localStorage.getItem('meusFilmes'), '[]');
});

teste('salvarCache nunca lança erro, mesmo se continuar sem espaço', function () {
  const original = localStorage.setItem;
  localStorage.setItem = function () { throw new Error('cheio'); };
  try {
    salvarCache('y', 1);
  } finally {
    localStorage.setItem = original;
  }
});

teste('obterEmAlta monta a busca e guarda só os campos que a tela usa', async function () {
  localStorage.removeItem('cache:emAlta');
  const urls = [];
  const json = {
    results: [{
      id: 1, title: 'A', overview: 'S', poster_path: '/p.jpg', backdrop_path: '/b.jpg',
      release_date: '2024-01-01', vote_average: 7.5, vote_count: 300, popularity: 99, genre_ids: [28]
    }]
  };
  await apiComFetchFalso(apiFetchQueResponde(json, urls), async function () {
    igual(await obterEmAlta(), [{
      id: 1, title: 'A', overview: 'S', poster_path: '/p.jpg', backdrop_path: '/b.jpg',
      release_date: '2024-01-01', vote_average: 7.5, vote_count: 300
    }]);
  });
  const url = urls[0];
  verdadeiro(!url.includes('vote_average.gte'));
  verdadeiro(url.includes('/discover/movie?'));
  verdadeiro(url.includes('watch_region=BR'));
  verdadeiro(url.includes('with_watch_monetization_types=flatrate%7Cfree%7Cads'));
  verdadeiro(url.includes('sort_by=popularity.desc'));
  verdadeiro(url.includes('page=1'));
  verdadeiro(!url.includes('with_watch_providers'));
});

teste('obterEmAlta com soNotaAlta pede nota e votos e filtra > 8', async function () {
  localStorage.removeItem('cache:emAlta:nota8');
  const urls = [];
  const json = { results: [
    { id: 1, title: 'A', vote_average: 8.0, vote_count: 900 },
    { id: 2, title: 'B', vote_average: 8.6, vote_count: 900 }
  ] };
  await apiComFetchFalso(apiFetchQueResponde(json, urls), async function () {
    const filmes = await obterEmAlta({ soNotaAlta: true });
    igual(filmes.map(function (f) { return f.id; }), [2]);
  });
  verdadeiro(urls[0].includes('vote_average.gte=8'));
  verdadeiro(urls[0].includes('vote_count.gte=200'));
});

teste('obterEmAlta guarda cada modo num cache separado', async function () {
  localStorage.removeItem('cache:emAlta');
  localStorage.removeItem('cache:emAlta:nota8');
  const urls = [];
  await apiComFetchFalso(apiFetchQueResponde({ results: [] }, urls), async function () {
    await obterEmAlta();
    await obterEmAlta({ soNotaAlta: true });
    await obterEmAlta({ soNotaAlta: true });
    igual(urls.length, 2);
  });
});

teste('obterEmAlta usa o cache', async function () {
  localStorage.removeItem('cache:emAlta');
  const urls = [];
  await apiComFetchFalso(apiFetchQueResponde({ results: [{ id: 5, title: 'B' }] }, urls), async function () {
    await obterEmAlta();
    igual((await obterEmAlta())[0].id, 5);
    igual(urls.length, 1);
  });
});
