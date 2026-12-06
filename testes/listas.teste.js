// Testes das regras puras das listas (Quero assistir, Assistido e Favoritos).
var filmeA = { id: 1, titulo: 'A', poster: null, ano: '2020' };
var T1 = '2026-01-01T00:00:00Z', T2 = '2026-02-01T00:00:00Z';

teste('aplicarAcao: quero em filme sem marca', () => {
  igual(aplicarAcao(null, 'quero', filmeA, T1),
    { id: 1, titulo: 'A', poster: null, ano: '2020', status: 'quero', avaliacao: null, favorito: false, data: T1 });
});
teste('aplicarAcao: quero de novo desmarca', () => {
  igual(aplicarAcao(aplicarAcao(null, 'quero', filmeA, T1), 'quero', filmeA, T2), null);
});
teste('aplicarAcao: gostei tira de quero', () => {
  var r = aplicarAcao(aplicarAcao(null, 'quero', filmeA, T1), 'gostei', filmeA, T2);
  igual([r.status, r.avaliacao, r.favorito, r.data], ['assistido', 'gostei', false, T2]);
});
teste('aplicarAcao: clicar no 👍 ativo desmarca', () => {
  igual(aplicarAcao(aplicarAcao(null, 'gostei', filmeA, T1), 'gostei', filmeA, T2), null);
});
teste('aplicarAcao: trocar 👍 por 👎 mantém o favorito', () => {
  var fav = aplicarAcao(aplicarAcao(null, 'gostei', filmeA, T1), 'favorito', filmeA, T1);
  var r = aplicarAcao(fav, 'naoGostei', filmeA, T2);
  igual([r.avaliacao, r.favorito], ['naoGostei', true]);
});
teste('aplicarAcao: quero em assistido perde o favorito', () => {
  var fav = aplicarAcao(aplicarAcao(null, 'gostei', filmeA, T1), 'favorito', filmeA, T1);
  var r = aplicarAcao(fav, 'quero', filmeA, T2);
  igual([r.status, r.avaliacao, r.favorito], ['quero', null, false]);
});
teste('aplicarAcao: favorito liga e desliga', () => {
  var g = aplicarAcao(null, 'gostei', filmeA, T1);
  igual(aplicarAcao(g, 'favorito', filmeA, T2).favorito, true);
  igual(aplicarAcao(aplicarAcao(g, 'favorito', filmeA, T2), 'favorito', filmeA, T2).favorito, false);
});
teste('aplicarAcao: favorito sem assistir não muda nada', () => {
  igual(aplicarAcao(null, 'favorito', filmeA, T1), null);
  var q = aplicarAcao(null, 'quero', filmeA, T1);
  igual(aplicarAcao(q, 'favorito', filmeA, T2), q);
});
teste('aplicarAcao não modifica o item recebido', () => {
  var g = aplicarAcao(null, 'gostei', filmeA, T1);
  aplicarAcao(g, 'favorito', filmeA, T2);
  igual(g.favorito, false);
  igual(g.data, T1);
});
teste('itemDaLinha e linhaDoItem fazem ida e volta', () => {
  var item = aplicarAcao(null, 'gostei', filmeA, T1);
  var linha = linhaDoItem(item, 'u1');
  igual([linha.user_id, linha.filme_id, linha.status], ['u1', 1, 'assistido']);
  igual(itemDaLinha(linha), item);
});
teste('listaEhValida aceita o formato novo e o antigo', () => {
  igual(listaEhValida([aplicarAcao(null, 'quero', filmeA, T1)]), true);
  igual(listaEhValida([{ id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'gostei', data: T1 }]), true);
  igual(listaEhValida([]), true);
  igual(listaEhValida({}), false);
  igual(listaEhValida([{ id: '1' }]), false);
  igual(listaEhValida([Object.assign(aplicarAcao(null, 'quero', filmeA, T1), { favorito: true })]), false);
  igual(listaEhValida([Object.assign(aplicarAcao(null, 'gostei', filmeA, T1), { avaliacao: null })]), false);
  igual(listaEhValida([{ id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'talvez', data: T1 }]), false);
});
teste('listaEhValida rejeita data que não é data e id que não é inteiro', () => {
  var antigo = { id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'gostei', data: T1 };
  igual(listaEhValida([Object.assign({}, antigo, { data: 'abc' })]), false);
  igual(listaEhValida([Object.assign({}, antigo, { id: 1.5 })]), false);
  var novo = aplicarAcao(null, 'quero', filmeA, T1);
  igual(listaEhValida([Object.assign({}, novo, { data: 'abc' })]), false);
  igual(listaEhValida([Object.assign({}, novo, { id: 1.5 })]), false);
  igual(listaEhValida([antigo, novo]), true);
});
teste('normalizarImportada converte o antigo e tira ids repetidos', () => {
  var antigo = { id: 1, titulo: 'A', poster: null, ano: '2020', avaliacao: 'naoGostei', data: T1 };
  var novo = aplicarAcao(null, 'quero', filmeA, T2);
  var r = normalizarImportada([antigo, novo]);
  igual(r.length, 1);
  igual(r[0].status, 'quero');
  igual(normalizarImportada([antigo])[0],
    { id: 1, titulo: 'A', poster: null, ano: '2020', status: 'assistido', avaliacao: 'naoGostei', favorito: false, data: T1 });
});
teste('normalizarImportada compara datas com Date.parse', () => {
  var comZ = aplicarAcao(null, 'quero', filmeA, '2026-01-01T00:00:00Z');
  var comMais = aplicarAcao(null, 'gostei', filmeA, '2026-01-01T00:00:00.500+00:00');
  igual(normalizarImportada([comMais, comZ])[0].status, 'assistido');
});
teste('juntarListas: a mais recente vence', () => {
  var velho = aplicarAcao(null, 'quero', filmeA, T1);
  var novo = aplicarAcao(null, 'gostei', filmeA, T2);
  igual(juntarListas([velho], [novo]), [novo]);
  igual(juntarListas([novo], [velho]), [novo]);
});
teste('juntarListas: soma filmes diferentes', () => {
  var a = aplicarAcao(null, 'quero', filmeA, T1);
  var b = aplicarAcao(null, 'quero', { id: 2, titulo: 'B', poster: null, ano: '' }, T1);
  igual(juntarListas([a], [b]).length, 2);
});
teste('juntarListas compara datas com Date.parse (Z contra +00:00)', () => {
  var daApp = aplicarAcao(null, 'quero', filmeA, '2026-01-01T00:00:00Z');
  var doBanco = aplicarAcao(null, 'gostei', filmeA, '2026-01-01T00:00:00.500+00:00');
  igual(juntarListas([daApp], [doBanco])[0].status, 'assistido');
});
teste('itensQueMudam: só filmes novos ou mais recentes', () => {
  var filmeB = { id: 2, titulo: 'B', poster: null, ano: '' };
  var filmeC = { id: 3, titulo: 'C', poster: null, ano: '' };
  var atualA = aplicarAcao(null, 'naoGostei', filmeA, T2);   // na lista, mais novo
  var atualB = aplicarAcao(null, 'quero', filmeB, T1);       // na lista, mais velho
  var importadoA = aplicarAcao(null, 'gostei', filmeA, T1);  // perde: mais velho
  var importadoB = aplicarAcao(null, 'gostei', filmeB, T2);  // ganha: mais novo
  var importadoC = aplicarAcao(null, 'gostei', filmeC, T1);  // ganha: filme novo
  igual(itensQueMudam([atualA, atualB], [importadoA, importadoB, importadoC]), [importadoB, importadoC]);
});
teste('itensQueMudam: nada muda com a mesma data ou lista vazia', () => {
  var a = aplicarAcao(null, 'gostei', filmeA, T1);
  igual(itensQueMudam([a], [aplicarAcao(null, 'naoGostei', filmeA, T1)]), []);
  igual(itensQueMudam([a], []), []);
});
teste('itensQueMudam compara datas com Date.parse (Z contra +00:00)', () => {
  var doBanco = aplicarAcao(null, 'quero', filmeA, '2026-01-01T00:00:00.500+00:00');
  var importado = aplicarAcao(null, 'gostei', filmeA, '2026-01-01T00:00:00Z');
  igual(itensQueMudam([doBanco], [importado]), []);
});
teste('separarAssistidos e filmesQuero', () => {
  var g = aplicarAcao(null, 'gostei', { id: 1, titulo: 'A', poster: null, ano: '' }, T1);
  var filmeB = { id: 2, titulo: 'B', poster: null, ano: '' };
  var f = aplicarAcao(aplicarAcao(null, 'gostei', filmeB, T2), 'favorito', filmeB, T2);
  var n = aplicarAcao(null, 'naoGostei', { id: 3, titulo: 'C', poster: null, ano: '' }, T1);
  var q = aplicarAcao(null, 'quero', { id: 4, titulo: 'D', poster: null, ano: '' }, T1);
  var s = separarAssistidos([g, f, n, q]);
  igual([s.favoritos.length, s.gostei.length, s.naoGostei.length], [1, 1, 1]);
  igual(s.favoritos[0].id, 2);
  igual(filmesQuero([g, q]).map(function (x) { return x.id; }), [4]);
});
teste('separarAssistidos e filmesQuero ordenam do mais recente para o mais antigo', () => {
  var velho = aplicarAcao(null, 'gostei', { id: 1, titulo: 'A', poster: null, ano: '' }, T1);
  var novo = aplicarAcao(null, 'gostei', { id: 2, titulo: 'B', poster: null, ano: '' }, T2);
  igual(separarAssistidos([velho, novo]).gostei.map(function (x) { return x.id; }), [2, 1]);
  var q1 = aplicarAcao(null, 'quero', { id: 3, titulo: 'C', poster: null, ano: '' }, T1);
  var q2 = aplicarAcao(null, 'quero', { id: 4, titulo: 'D', poster: null, ano: '' }, T2);
  igual(filmesQuero([q1, q2]).map(function (x) { return x.id; }), [4, 3]);
});
teste('textoParaExportar', () => {
  var item = aplicarAcao(null, 'quero', filmeA, T1);
  igual(JSON.parse(textoParaExportar([item])), [item]);
});
