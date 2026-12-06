// Testes de js/sugestoes.js. Sem rede: tudo com filmes e fontes falsas.

function sugMarcado(id, avaliacao, data) {
  return { id: id, titulo: 'F' + id, poster: null, ano: '2020', avaliacao: avaliacao, data: data || '2024-01-01T00:00:00.000Z' };
}
function sugFilme(id, popularity) {
  return { id: id, title: 'F' + id, popularity: popularity || 0 };
}
const SUG_STREAMING = { flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/n.png' }] };
const SUG_ALUGUEL = { rent: [{ provider_id: 2, provider_name: 'Apple', logo_path: '/a.png' }] };

teste('soma e subtrai pontos', function () {
  const r = pontuarCandidatos({
    gostei: [sugMarcado(1, 'gostei'), sugMarcado(2, 'gostei')],
    naoGostei: [sugMarcado(3, 'naoGostei')],
    recomendacoes: { 1: [sugFilme(10)], 2: [sugFilme(10)], 3: [sugFilme(10)] }
  });
  igual(r.length, 1);
  igual(r[0].pontos, 1);
});

teste('remove pontuação zero', function () {
  const r = pontuarCandidatos({
    gostei: [sugMarcado(1, 'gostei')],
    naoGostei: [sugMarcado(3, 'naoGostei')],
    recomendacoes: { 1: [sugFilme(11)], 3: [sugFilme(11)] }
  });
  igual(r.length, 0);
});

teste('remove filmes já marcados', function () {
  const r = pontuarCandidatos({
    gostei: [sugMarcado(1, 'gostei'), sugMarcado(2, 'gostei')],
    naoGostei: [],
    recomendacoes: { 1: [sugFilme(2), sugFilme(12)] }
  });
  igual(r.map(function (c) { return c.filme.id; }), [12]);
});

teste('remove filmes marcados fora do corte (idsMarcados)', function () {
  const r = pontuarCandidatos({
    gostei: [sugMarcado(1, 'gostei')],
    naoGostei: [],
    recomendacoes: { 1: [sugFilme(99)] },
    idsMarcados: [1, 99]
  });
  igual(r.length, 0);
});

teste('um grupo só por filme', function () {
  const gostei = [sugMarcado(2, 'gostei'), sugMarcado(1, 'gostei')];
  const cands = pontuarCandidatos({
    gostei: gostei,
    naoGostei: [],
    recomendacoes: { 1: [sugFilme(20)], 2: [sugFilme(20)] }
  });
  const grupos = agruparSugestoes(cands, gostei, { 20: SUG_STREAMING });
  igual(grupos.length, 1);
  igual(grupos[0].origem.id, 2);
  igual(grupos[0].filmes.length, 1);
  igual(cands[0].origemId, 2);
});

teste('agrupa só o que está em streaming', function () {
  const gostei = [sugMarcado(1, 'gostei'), sugMarcado(2, 'gostei')];
  const cands = [
    { filme: sugFilme(30), pontos: 1, origemId: 1 },
    { filme: sugFilme(31), pontos: 1, origemId: 1 },
    { filme: sugFilme(32), pontos: 1, origemId: 2 }
  ];
  const grupos = agruparSugestoes(cands, gostei, { 30: SUG_STREAMING, 31: SUG_ALUGUEL, 32: SUG_ALUGUEL });
  igual(grupos.length, 1);
  igual(grupos[0].filmes.map(function (f) { return f.id; }), [30]);
  igual(grupos[0].filmes[0].servicos.length, 1);
});

teste('ordena por pontos e depois popularidade', function () {
  const gostei = [sugMarcado(1, 'gostei')];
  const cands = [
    { filme: sugFilme(40, 5), pontos: 1, origemId: 1 },
    { filme: sugFilme(41, 99), pontos: 1, origemId: 1 },
    { filme: sugFilme(42, 1), pontos: 2, origemId: 1 }
  ];
  const prov = { 40: SUG_STREAMING, 41: SUG_STREAMING, 42: SUG_STREAMING };
  const grupos = agruparSugestoes(cands, gostei, prov);
  igual(grupos[0].filmes.map(function (f) { return f.id; }), [42, 41, 40]);
});

teste('montarSugestoes respeita os limites', async function () {
  const meus = [];
  for (let i = 1; i <= 12; i++) {
    // data cresce com o id: ids 3..12 são os 10 mais recentes
    meus.push(sugMarcado(i, 'gostei', '2024-01-' + (i < 10 ? '0' + i : i) + 'T00:00:00.000Z'));
  }
  const chamadas = [];
  const fontes = {
    obterRecomendacoes: async function (id) { chamadas.push(id); return [sugFilme(1000)]; },
    obterOndeAssistir: async function () { return SUG_STREAMING; }
  };
  const grupos = await montarSugestoes(meus, fontes);
  igual(chamadas.length, 10);
  igual(chamadas.slice().sort(function (a, b) { return a - b; }), [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  igual(grupos.length, 1);
  igual(grupos[0].origem.id, 12);
});

teste('montarSugestoes: uma recomendação que falha não derruba as outras', async function () {
  const meus = [
    sugMarcado(1, 'gostei', '2024-01-01T00:00:00.000Z'),
    sugMarcado(2, 'gostei', '2024-01-02T00:00:00.000Z')
  ];
  const fontes = {
    obterRecomendacoes: async function (id) {
      if (id === 1) throw new Error('falhou');
      return [sugFilme(1000)];
    },
    obterOndeAssistir: async function () { return SUG_STREAMING; }
  };
  const grupos = await montarSugestoes(meus, fontes);
  igual(grupos.length, 1);
  igual(grupos[0].origem.id, 2);
});

teste('montarSugestoes: se todas as recomendações falham, rejeita', async function () {
  const meus = [
    sugMarcado(1, 'gostei', '2024-01-01T00:00:00.000Z'),
    sugMarcado(2, 'gostei', '2024-01-02T00:00:00.000Z')
  ];
  const fontes = {
    obterRecomendacoes: async function () { throw new Error('sem internet'); },
    obterOndeAssistir: async function () { return SUG_STREAMING; }
  };
  const erro = await apiEsperarErro(montarSugestoes(meus, fontes));
  igual(erro.message, 'sem internet');
});

teste('montarSugestoes: um "onde assistir" que falha só tira aquele filme', async function () {
  const meus = [sugMarcado(1, 'gostei', '2024-01-01T00:00:00.000Z')];
  const fontes = {
    obterRecomendacoes: async function () { return [sugFilme(1000), sugFilme(1001)]; },
    obterOndeAssistir: async function (id) {
      if (id === 1000) throw new Error('falhou');
      return SUG_STREAMING;
    }
  };
  const grupos = await montarSugestoes(meus, fontes);
  igual(grupos[0].filmes.map(function (f) { return f.id; }), [1001]);
});

teste('montarSugestoes: usa só os 20 "não gostei" mais recentes', async function () {
  const meus = [sugMarcado(500, 'gostei', '2024-06-01T00:00:00.000Z')];
  for (let i = 1; i <= 22; i++) {
    meus.push(sugMarcado(i, 'naoGostei', '2024-01-' + (i < 10 ? '0' + i : i) + 'T00:00:00.000Z'));
  }
  const chamadas = [];
  const fontes = {
    obterRecomendacoes: async function (id) { chamadas.push(id); return [sugFilme(1000)]; },
    obterOndeAssistir: async function () { return SUG_STREAMING; }
  };
  await montarSugestoes(meus, fontes);
  const naoGostei = chamadas.filter(function (id) { return id !== 500; })
    .sort(function (a, b) { return a - b; });
  igual(naoGostei.length, 20);
  igual(naoGostei, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]);
});

teste('passaNoFiltroNota: acima de 8 com 200+ votos', function () {
  igual(passaNoFiltroNota({ vote_average: 8.1, vote_count: 200 }), true);
  igual(passaNoFiltroNota({ vote_average: 8, vote_count: 5000 }), false);   // 8,0 exato não passa
  igual(passaNoFiltroNota({ vote_average: 9.5, vote_count: 12 }), false);  // poucos votos
  igual(passaNoFiltroNota({ vote_average: 8.5 }), false);                   // sem vote_count
  igual(passaNoFiltroNota({}), false);
});

teste('filtrarGruposPorNota tira filmes e grupos vazios', function () {
  const alto = { id: 1, vote_average: 8.4, vote_count: 900 };
  const baixo = { id: 2, vote_average: 6.0, vote_count: 900 };
  const grupos = [
    { origem: { id: 10 }, filmes: [alto, baixo] },
    { origem: { id: 11 }, filmes: [baixo] }
  ];
  const r = filtrarGruposPorNota(grupos);
  igual(r.length, 1);
  igual(r[0].origem.id, 10);
  igual(r[0].filmes.map(function (f) { return f.id; }), [1]);
  igual(grupos[0].filmes.length, 2); // não altera o original
});

teste('maisRecentePrimeiro compara o instante, não o texto', function () {
  // Como texto, '...00Z' vem depois de '...00.500+00:00'; como hora, é o contrário.
  const velho = { data: '2026-01-01T00:00:00Z' };
  const novo = { data: '2026-01-01T00:00:00.500+00:00' };
  igual([velho, novo].sort(maisRecentePrimeiro), [novo, velho]);
  igual([novo, velho].sort(maisRecentePrimeiro), [novo, velho]);
});
