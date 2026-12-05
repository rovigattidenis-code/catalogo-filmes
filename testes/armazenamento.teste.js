// Testes do armazenamento de "Meus filmes".
var filmeValido = { id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'gostei', data: '2026-01-01T00:00:00Z' };

teste('lerMeusFilmes vazio', () => {
  localStorage.clear();
  igual(lerMeusFilmes(), []);
});

teste('lerMeusFilmes corrompido', () => {
  localStorage.clear();
  localStorage.setItem('meusFilmes', '{quebrado');
  igual(lerMeusFilmes(), []);
});

teste('marcarFilme salva', () => {
  localStorage.clear();
  marcarFilme({ id: 1, titulo: 'A', poster: null, ano: '2020' }, 'gostei', '2026-01-01T00:00:00Z');
  igual(lerMeusFilmes()[0].avaliacao, 'gostei');
  igual(lerMeusFilmes().length, 1);
});

teste('marcarFilme troca a avaliação', () => {
  localStorage.clear();
  var filme = { id: 1, titulo: 'A', poster: null, ano: '2020' };
  marcarFilme(filme, 'gostei', '2026-01-01T00:00:00Z');
  marcarFilme(filme, 'naoGostei', '2026-01-02T00:00:00Z');
  igual(lerMeusFilmes().length, 1);
  igual(avaliacaoDe(1), 'naoGostei');
});

teste('desmarcarFilme', () => {
  localStorage.clear();
  marcarFilme({ id: 1, titulo: 'A', poster: null, ano: '2020' }, 'gostei', '2026-01-01T00:00:00Z');
  desmarcarFilme(1);
  igual(avaliacaoDe(1), null);
});

teste('listaEhValida', () => {
  igual(listaEhValida([filmeValido]), true);
  igual(listaEhValida([]), true);
  igual(listaEhValida({}), false);
  igual(listaEhValida([{ id: '1' }]), false);
  igual(listaEhValida([Object.assign({}, filmeValido, { avaliacao: 'talvez' })]), false);
});

teste('juntarListas soma', () => {
  var a = [Object.assign({}, filmeValido, { id: 1 })];
  var b = [Object.assign({}, filmeValido, { id: 2 })];
  igual(juntarListas(a, b).length, 2);
});

teste('juntarListas: a mais recente vence', () => {
  var gostei = Object.assign({}, filmeValido, { avaliacao: 'gostei', data: '2026-01-01T00:00:00Z' });
  var naoGostei = Object.assign({}, filmeValido, { avaliacao: 'naoGostei', data: '2026-02-01T00:00:00Z' });
  var r1 = juntarListas([gostei], [naoGostei]);
  igual(r1.length, 1);
  igual(r1[0].avaliacao, 'naoGostei');
  var r2 = juntarListas([naoGostei], [gostei]);
  igual(r2.length, 1);
  igual(r2[0].avaliacao, 'naoGostei');
});

teste('textoParaExportar', () => {
  igual(JSON.parse(textoParaExportar([filmeValido])), [filmeValido]);
});
