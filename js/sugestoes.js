// Lógica das sugestões: transforma os filmes marcados em recomendações.
// Funciona sem tela e sem rede própria (a rede vem de js/api.js).

const MAX_GOSTEI = 10;
const MAX_NAO_GOSTEI = 20;
const TAMANHO_LOTE = 5;

// Soma +1 para cada 👍 que recomenda o filme e -1 para cada 👎.
// Devolve só candidatos com pontos > 0 que ainda não foram marcados.
// O "origemId" é o primeiro 👍 da lista "gostei" que recomenda o filme.
function pontuarCandidatos(dados) {
  const idsMarcados = dados.idsMarcados ||
    dados.gostei.concat(dados.naoGostei).map(function (f) { return f.id; });
  const candidatos = {}; // id do candidato -> { filme, pontos, origemId }

  function somar(marcado, valor) {
    (dados.recomendacoes[marcado.id] || []).forEach(function (filme) {
      if (!candidatos[filme.id]) {
        candidatos[filme.id] = { filme: filme, pontos: 0, origemId: null };
      }
      candidatos[filme.id].pontos += valor;
      if (valor > 0 && candidatos[filme.id].origemId === null) {
        candidatos[filme.id].origemId = marcado.id;
      }
    });
  }

  dados.gostei.forEach(function (m) { somar(m, 1); });
  dados.naoGostei.forEach(function (m) { somar(m, -1); });

  return Object.keys(candidatos)
    .map(function (id) { return candidatos[id]; })
    .filter(function (c) {
      return c.pontos > 0 && idsMarcados.indexOf(c.filme.id) === -1;
    });
}

// Mantém só o que está em streaming, agrupa por filme de origem
// (na ordem de "gostei") e ordena por pontos e depois popularidade.
function agruparSugestoes(candidatos, gostei, provedores) {
  const grupos = gostei.map(function (origem) {
    const filmes = candidatos
      .filter(function (c) {
        return c.origemId === origem.id && estaEmStreaming(provedores[c.filme.id]);
      })
      .sort(function (a, b) {
        return (b.pontos - a.pontos) || ((b.filme.popularity || 0) - (a.filme.popularity || 0));
      })
      .map(function (c) {
        return Object.assign({}, c.filme, {
          pontos: c.pontos,
          servicos: servicosDe(provedores[c.filme.id])
        });
      });
    return { origem: origem, filmes: filmes };
  });
  return grupos.filter(function (g) { return g.filmes.length > 0; });
}

function maisRecentePrimeiro(a, b) {
  // Compara o instante (não o texto): '...Z' e '...+00:00' são escritas diferentes.
  return Date.parse(b.data) - Date.parse(a.data);
}

// Faz o fluxo completo. "fontes" existe para os testes trocarem a rede.
async function montarSugestoes(meusFilmes, fontes = { obterRecomendacoes, obterOndeAssistir }) {
  const gostei = meusFilmes
    .filter(function (f) { return f.avaliacao === 'gostei'; })
    .sort(maisRecentePrimeiro)
    .slice(0, MAX_GOSTEI);
  const naoGostei = meusFilmes
    .filter(function (f) { return f.avaliacao === 'naoGostei'; })
    .sort(maisRecentePrimeiro)
    .slice(0, MAX_NAO_GOSTEI);

  const escolhidos = gostei.concat(naoGostei);
  // Se uma chamada falhar, aquele filme fica sem recomendações (lista vazia).
  const erros = [];
  const listas = await emLotes(escolhidos, TAMANHO_LOTE, async function (m) {
    try {
      return await fontes.obterRecomendacoes(m.id);
    } catch (erro) {
      erros.push(erro);
      return [];
    }
  });
  // Se TODAS falharam, o problema é geral (internet/chave): avisa a tela.
  if (erros.length > 0 && erros.length === escolhidos.length) throw erros[0];
  const recomendacoes = {};
  escolhidos.forEach(function (m, i) { recomendacoes[m.id] = listas[i]; });

  const candidatos = pontuarCandidatos({
    gostei: gostei,
    naoGostei: naoGostei,
    recomendacoes: recomendacoes,
    idsMarcados: meusFilmes.map(function (f) { return f.id; })
  });

  // Se não der para saber onde assistir, aquele filme simplesmente não aparece.
  const respostas = await emLotes(candidatos, TAMANHO_LOTE, async function (c) {
    try {
      return await fontes.obterOndeAssistir(c.filme.id);
    } catch (erro) {
      return null;
    }
  });
  const provedores = {};
  candidatos.forEach(function (c, i) { provedores[c.filme.id] = respostas[i]; });

  return agruparSugestoes(candidatos, gostei, provedores);
}

// Filtro "Só nota 8+": nota acima de 8 e votos suficientes para a nota valer.
const NOTA_MINIMA = 8;
const VOTOS_MINIMOS = 200;

function passaNoFiltroNota(filme) {
  return typeof filme.vote_average === 'number' &&
    typeof filme.vote_count === 'number' &&
    filme.vote_average > NOTA_MINIMA &&
    filme.vote_count >= VOTOS_MINIMOS;
}

// Devolve grupos novos só com os filmes que passam; grupos vazios saem.
function filtrarGruposPorNota(grupos) {
  return grupos
    .map(function (g) {
      return { origem: g.origem, filmes: g.filmes.filter(passaNoFiltroNota) };
    })
    .filter(function (g) { return g.filmes.length > 0; });
}
