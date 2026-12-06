// A lista de filmes do usuário logado, guardada no Supabase (tabela filmes_usuario).
// As telas leem daqui e pedem mudanças por aqui; as regras ficam em js/listas.js.
//
// Eventos disparados no document:
// - 'meusFilmesMudou': os itens da lista mudaram.
// - 'estadoDaListaMudou': o estado mudou (semLogin, carregando, pronta, erro) ou
//   começou/terminou uma gravação. Quando só a gravação mudou, o evento vem com
//   detail.soGravando = true: as telas que não têm botões podem ignorá-lo.

// estado: 'semLogin' | 'carregando' | 'pronta' | 'erro'
// itens: os filmes da lista (formato descrito em js/listas.js)
// gravando: true enquanto uma mudança está indo para o Supabase
var minhaLista = { estado: 'semLogin', itens: [], gravando: false };

// Sobe a cada carregamento (e ao sair). Uma resposta com número velho é ignorada.
var numeroDoCarregamento = 0;

// Devolve uma cópia da lista (mesmo nome de antes, usado pelas Sugestões).
function lerMeusFilmes() {
  return minhaLista.itens.slice();
}

// Devolve o item do filme, ou null se ele não está na lista.
function itemDe(id) {
  var achado = minhaLista.itens.find(function (f) { return f.id === id; });
  return achado || null;
}

// Devolve o id do usuário logado, ou null.
function idDoUsuario() {
  var usuario = usuarioAtual();
  return usuario ? usuario.id : null;
}

function avisarEstado(soGravando) {
  document.dispatchEvent(new CustomEvent('estadoDaListaMudou', { detail: { soGravando: soGravando } }));
}

function avisarItens() {
  document.dispatchEvent(new Event('meusFilmesMudou'));
}

// Liga ou desliga o "gravando" e avisa as telas (os botões se desativam).
function mudarGravando(valor) {
  minhaLista.gravando = valor;
  avisarEstado(true);
}

// Busca a lista do usuário logado no Supabase.
async function carregarMinhaLista() {
  var numero = ++numeroDoCarregamento;
  var idNoInicio = idDoUsuario();
  if (!clienteSupabase || !idNoInicio) return;

  minhaLista.itens = [];
  minhaLista.estado = 'carregando';
  avisarItens();
  avisarEstado(false); // depois dos itens: as Sugestões se redesenham já com a lista nova

  var linhas = null;
  try {
    var resposta = await clienteSupabase.from('filmes_usuario').select('*');
    if (!resposta.error) linhas = resposta.data || [];
    else console.error(resposta.error);
  } catch (erro) {
    console.error(erro);
  }

  // Chegou atrasada: começou outro carregamento, a pessoa saiu ou trocou de conta.
  if (numero !== numeroDoCarregamento || idDoUsuario() !== idNoInicio) return;

  if (linhas === null) {
    minhaLista.estado = 'erro';
  } else {
    minhaLista.itens = linhas.map(itemDaLinha);
    minhaLista.estado = 'pronta';
  }
  avisarItens();
  avisarEstado(false); // depois dos itens: as Sugestões se redesenham já com a lista nova
}

// Aplica o clique de um botão (acao: 'quero', 'gostei', 'naoGostei' ou 'favorito').
// filme: { id, titulo, poster, ano }. Devolve true se salvou.
async function mudarFilme(filme, acao) {
  // Só uma gravação por vez: evita marcar e desmarcar num duplo clique.
  if (minhaLista.estado !== 'pronta' || minhaLista.gravando) return false;
  var idNoInicio = idDoUsuario();
  if (!idNoInicio) return false;

  var novo = aplicarAcao(itemDe(filme.id), acao, filme);
  var deuCerto = false;
  mudarGravando(true);
  try {
    var resposta;
    if (novo === null) {
      resposta = await clienteSupabase.from('filmes_usuario').delete().eq('filme_id', filme.id);
    } else {
      resposta = await clienteSupabase.from('filmes_usuario')
        .upsert(linhaDoItem(novo, idNoInicio), { onConflict: 'user_id,filme_id' });
    }
    if (resposta.error) console.error(resposta.error);
    else deuCerto = true;
  } catch (erro) {
    console.error(erro);
  } finally {
    mudarGravando(false);
  }

  // A pessoa saiu ou trocou de conta durante a gravação: não mexe na lista nova.
  if (idDoUsuario() !== idNoInicio) return false;

  if (!deuCerto) {
    alert('Não foi possível salvar. Verifique sua internet.');
    return false;
  }

  var semEste = minhaLista.itens.filter(function (f) { return f.id !== filme.id; });
  if (novo !== null) semEste.push(novo);
  minhaLista.itens = semEste;
  avisarItens();
  return true;
}

// Grava vários itens de uma vez (usado pela importação). Devolve true se salvou.
// Os itens não podem repetir o mesmo id (normalizarImportada já garante).
// A tela manda só os itens que mudam (itensQueMudam), nunca a lista inteira.
async function importarItens(itens) {
  if (minhaLista.estado !== 'pronta' || minhaLista.gravando) return false;
  var idNoInicio = idDoUsuario();
  if (!idNoInicio) return false;
  if (itens.length === 0) return true;

  var linhas = itens.map(function (item) { return linhaDoItem(item, idNoInicio); });
  var deuCerto = false;
  mudarGravando(true);
  try {
    var resposta = await clienteSupabase.from('filmes_usuario')
      .upsert(linhas, { onConflict: 'user_id,filme_id' });
    if (resposta.error) console.error(resposta.error);
    else deuCerto = true;
  } catch (erro) {
    console.error(erro);
  } finally {
    mudarGravando(false);
  }
  return deuCerto && idDoUsuario() === idNoInicio;
}

// Entrou, saiu ou trocou de conta.
document.addEventListener('contaMudou', function () {
  if (usuarioAtual()) {
    carregarMinhaLista();
    return;
  }
  numeroDoCarregamento++; // um carregamento que ainda estava a caminho é ignorado
  minhaLista.itens = [];
  minhaLista.estado = 'semLogin';
  avisarItens();
  avisarEstado(false); // depois dos itens: as Sugestões se redesenham já com a lista nova
});
