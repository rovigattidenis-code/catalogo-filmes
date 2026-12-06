// Coisas guardadas no localStorage do navegador.
// A lista de filmes agora fica no Supabase (js/minha-lista.js); aqui sobram
// a leitura da lista antiga (para a pessoa baixar e importar) e o filtro de nota.

// Lê a lista antiga "Meus filmes" que ficava neste navegador, sem apagá-la.
// Se não existir ou estiver quebrada, devolve lista vazia.
function lerListaAntiga() {
  try {
    var lista = JSON.parse(localStorage.getItem('meusFilmes'));
    if (!Array.isArray(lista)) return [];
    // Ignora o que não for objeto (null, número, texto).
    return lista.filter(function (f) { return f && typeof f === 'object'; });
  } catch (erro) {
    return [];
  }
}

// Lê a escolha do filtro "Só nota 8+". Só o texto '1' significa ligado.
function lerFiltroNota() {
  try {
    return localStorage.getItem('filtroNota8') === '1';
  } catch (erro) {
    return false;
  }
}

// Guarda a escolha do filtro. Devolve true se deu certo.
function salvarFiltroNota(ligado) {
  try {
    localStorage.setItem('filtroNota8', ligado ? '1' : '0');
    return true;
  } catch (erro) {
    return false;
  }
}
