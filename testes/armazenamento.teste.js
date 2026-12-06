// Testes do armazenamento no navegador: lista antiga e filtro de nota.

teste('lerListaAntiga', () => {
  localStorage.clear();
  igual(lerListaAntiga(), []);
  localStorage.setItem('meusFilmes', '{quebrado');
  igual(lerListaAntiga(), []);
  var antigo = { id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'gostei', data: '2026-01-01T00:00:00Z' };
  localStorage.setItem('meusFilmes', JSON.stringify([antigo]));
  igual(lerListaAntiga(), [antigo]);
  igual(localStorage.getItem('meusFilmes') !== null, true); // não apaga
});

teste('lerListaAntiga ignora itens que não são objetos', function () {
  var valido = { id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'gostei', data: '2026-01-01T00:00:00Z' };
  localStorage.setItem('meusFilmes', JSON.stringify([null, 5, 'x', valido]));
  igual(lerListaAntiga(), [valido]);
  localStorage.removeItem('meusFilmes');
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
