// Conta do usuário: cliente do Supabase, entrar, criar conta e sair.
// Se faltar a configuração ou a biblioteca, o app abre normalmente, só sem login.

// O cliente do Supabase, ou null quando o login não está disponível.
var clienteSupabase = null;
// O usuário que está logado agora: { id, email } ou null.
var usuarioDaConta = null;

// Cria o cliente só se tudo o que ele precisa existir.
if (typeof supabase !== 'undefined' &&
    typeof CONFIG !== 'undefined' &&
    typeof CONFIG.SUPABASE_URL === 'string' &&
    CONFIG.SUPABASE_URL.indexOf('https://') === 0) {
  clienteSupabase = supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_CHAVE);
}

function loginDisponivel() {
  return clienteSupabase !== null;
}

function usuarioAtual() {
  return usuarioDaConta;
}

// Atualiza o usuário atual a partir da sessão do Supabase (ou null).
// Devolve true só se o id mudou: renovar o token não conta como mudança.
function trocarUsuario(sessao) {
  var novo = null;
  if (sessao && sessao.user) {
    novo = { id: sessao.user.id, email: sessao.user.email };
  }
  var idAntigo = usuarioDaConta ? usuarioDaConta.id : null;
  var idNovo = novo ? novo.id : null;
  usuarioDaConta = novo;
  return idAntigo !== idNovo;
}

// O Supabase avisa aqui quando alguém entra, sai ou o token é renovado.
// Também avisa a sessão salva ao abrir o site e a do link de confirmação do e-mail.
if (clienteSupabase) {
  clienteSupabase.auth.onAuthStateChange(function (evento, sessao) {
    if (trocarUsuario(sessao)) {
      // setTimeout: o Supabase pode travar se, dentro deste aviso, o app já
      // fizer outra chamada a ele (e quem escuta "contaMudou" vai consultar o banco).
      setTimeout(function () {
        document.dispatchEvent(new Event('contaMudou'));
      }, 0);
    }
  });
}

async function entrar(email, senha) {
  var resposta = await clienteSupabase.auth.signInWithPassword({ email: email, password: senha });
  if (resposta.error) throw resposta.error;
}

async function criarConta(email, senha) {
  var resposta = await clienteSupabase.auth.signUp({ email: email, password: senha });
  if (resposta.error) throw resposta.error;
}

async function sair() {
  var resposta = await clienteSupabase.auth.signOut();
  if (resposta.error) throw resposta.error;
}

// Traduz o erro do Supabase para uma frase simples.
function mensagemDeErroDaConta(erro) {
  var codigo = erro && erro.code;
  if (codigo === 'weak_password') return 'A senha precisa ter pelo menos 6 caracteres.';
  if (codigo === 'invalid_credentials') return 'E-mail ou senha errados.';
  if (codigo === 'email_not_confirmed') {
    return 'Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada.';
  }
  if (codigo === 'over_email_send_rate_limit') {
    return 'Muitos e-mails enviados. Espere alguns minutos e tente de novo.';
  }
  if ((erro && erro.name === 'AuthRetryableFetchError') || erro instanceof TypeError) {
    return 'Sem internet. Tente de novo.';
  }
  return 'Não foi possível entrar. Tente de novo.';
}
