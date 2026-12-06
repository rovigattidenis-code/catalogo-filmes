// Executor de testes no terminal: node testes/rodar.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const raiz = path.join(__dirname, '..');
const contexto = vm.createContext({ console: console });

// Carrega um arquivo no contexto compartilhado (mesmo escopo global).
function carregar(caminho) {
  vm.runInContext(fs.readFileSync(caminho, 'utf8'), contexto, { filename: caminho });
}

carregar(path.join(__dirname, 'mini-teste.js'));

// localStorage falso e chave de mentira, antes dos arquivos do app.
vm.runInContext(
  "globalThis.localStorage = criarLocalStorageFalso();" +
  "globalThis.CONFIG = { TMDB_CHAVE: 'teste' };",
  contexto
);

// Arquivos do app (pula os que ainda não existem).
['armazenamento.js', 'listas.js', 'conta.js', 'api.js', 'sugestoes.js'].forEach(function (nome) {
  const caminho = path.join(raiz, 'js', nome);
  if (fs.existsSync(caminho)) carregar(caminho);
});

// Todos os arquivos de teste.
fs.readdirSync(__dirname)
  .filter(function (nome) { return nome.endsWith('.teste.js'); })
  .sort()
  .forEach(function (nome) { carregar(path.join(__dirname, nome)); });

contexto.imprimir = function (ok, nome, erro) {
  if (ok) {
    console.log('✔ ' + nome);
  } else {
    console.log('✘ ' + nome + ' -> ' + erro.message);
  }
};

vm.runInContext('executarTestes(imprimir)', contexto).then(function (falhas) {
  console.log(falhas === 0 ? '\nTodos os testes passaram.' : '\n' + falhas + ' teste(s) falharam.');
  process.exit(falhas === 0 ? 0 : 1);
});
