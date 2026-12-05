// Mini biblioteca de testes (sem instalar nada).
// Uso: teste('nome', () => igual(atual, esperado));

// Lista onde cada teste registrado fica guardada.
const listaDeTestes = [];

// Registra um teste. A função pode ser normal ou async.
function teste(nome, funcao) {
  listaDeTestes.push({ nome: nome, funcao: funcao });
}

// Falha se os dois valores forem diferentes (compara como texto JSON).
function igual(atual, esperado) {
  const a = JSON.stringify(atual);
  const e = JSON.stringify(esperado);
  if (a !== e) {
    throw new Error('esperado ' + e + ' mas veio ' + a);
  }
}

// Falha se o valor não for verdadeiro.
function verdadeiro(valor) {
  if (!valor) {
    throw new Error('esperado um valor verdadeiro, mas veio ' + JSON.stringify(valor));
  }
}

// Cria um localStorage de mentira, que vive só na memória.
// Assim os testes nunca mexem na lista real do usuário.
function criarLocalStorageFalso() {
  const dados = new Map();
  return {
    getItem: function (chave) {
      return dados.has(chave) ? dados.get(chave) : null;
    },
    setItem: function (chave, valor) {
      dados.set(chave, String(valor));
    },
    removeItem: function (chave) {
      dados.delete(chave);
    },
    clear: function () {
      dados.clear();
    },
    key: function (posicao) {
      const chaves = Array.from(dados.keys());
      return posicao < chaves.length ? chaves[posicao] : null;
    },
    get length() {
      return dados.size;
    }
  };
}

// Roda todos os testes, um depois do outro (esperando os async).
// "mostrar(ok, nome, erro)" é chamada a cada teste. Devolve quantos falharam.
async function executarTestes(mostrar) {
  let falhas = 0;
  for (const t of listaDeTestes) {
    try {
      await t.funcao();
      mostrar(true, t.nome, null);
    } catch (erro) {
      falhas++;
      mostrar(false, t.nome, erro);
    }
  }
  return falhas;
}
