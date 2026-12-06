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

teste('salvarMeusFilmes devolve true quando salva', () => {
  localStorage.clear();
  igual(salvarMeusFilmes([filmeValido]), true);
});

teste('salvarMeusFilmes devolve false quando o navegador está cheio', () => {
  localStorage.clear();
  var original = localStorage.setItem;
  localStorage.setItem = function () { throw new Error('cheio'); };
  try {
    igual(salvarMeusFilmes([filmeValido]), false);
    marcarFilme({ id: 1, titulo: 'A', poster: null, ano: '2020' }, 'gostei');
    igual(salvouMeusFilmes, false);
  } finally {
    localStorage.setItem = original;
  }
});

teste('marcarFilme deixa salvouMeusFilmes verdadeiro quando dá certo', () => {
  localStorage.clear();
  marcarFilme({ id: 1, titulo: 'A', poster: null, ano: '2020' }, 'gostei');
  igual(salvouMeusFilmes, true);
});

teste('lerMeusFilmes ignora itens que não são objetos', () => {
  localStorage.clear();
  localStorage.setItem('meusFilmes', JSON.stringify([null, 5, 'x', filmeValido]));
  igual(lerMeusFilmes(), [filmeValido]);
  localStorage.setItem('meusFilmes', '[null]');
  igual(lerMeusFilmes(), []);
});

teste('filtro de nota começa desligado', function () {
  localStorage.removeItem('filtroNota8');
  igual(lerFiltroNota(), false);
});

teste('filtro de nota lembra ligado e desligado', function () {
  igual(salvarFiltroNota(true), true);
  igual(lerFiltroNota(), true);
  salvarFiltroNota(false);
  igual(lerFiltroNota(), false);
});

teste('filtro de nota com valor quebrado fica desligado', function () {
  localStorage.setItem('filtroNota8', 'abc');
  igual(lerFiltroNota(), false);
  localStorage.removeItem('filtroNota8');
});
