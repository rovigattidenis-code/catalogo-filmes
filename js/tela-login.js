// Janela de login e área da conta (botão Entrar / e-mail + Sair) no topo.
// Usa as funções de js/conta.js.

// Abre a janela de login. "aviso" é um texto opcional que aparece em cima
// (ex.: 'Entre para salvar seus filmes'). Funciona também por cima da janela de detalhe.
function abrirLogin(aviso) {
  const janela = document.getElementById('login');
  janela.textContent = '';

  const fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.className = 'fechar';
  fechar.textContent = '✕';
  fechar.setAttribute('aria-label', 'Fechar');
  fechar.addEventListener('click', function () { janela.close(); });
  janela.appendChild(fechar);

  const corpo = document.createElement('div');
  corpo.className = 'login-corpo';
  janela.appendChild(corpo);

  // Sem Supabase configurado: só explica o que fazer.
  if (!loginDisponivel()) {
    const naoConfigurado = document.createElement('p');
    naoConfigurado.className = 'login-mensagem';
    naoConfigurado.textContent = 'Login não configurado. Siga o LEIA-ME.md.';
    corpo.appendChild(naoConfigurado);
    if (!janela.open) janela.showModal();
    return;
  }

  const titulo = document.createElement('h2');
  titulo.textContent = 'Entrar';
  corpo.appendChild(titulo);

  if (aviso) {
    const textoAviso = document.createElement('p');
    textoAviso.className = 'login-aviso';
    textoAviso.textContent = aviso;
    corpo.appendChild(textoAviso);
  }

  const formulario = document.createElement('form');
  corpo.appendChild(formulario);

  const rotuloEmail = document.createElement('label');
  rotuloEmail.textContent = 'E-mail';
  const campoEmail = document.createElement('input');
  campoEmail.type = 'email';
  campoEmail.required = true;
  campoEmail.autocomplete = 'email';
  rotuloEmail.appendChild(campoEmail);
  formulario.appendChild(rotuloEmail);

  const rotuloSenha = document.createElement('label');
  rotuloSenha.textContent = 'Senha';
  const campoSenha = document.createElement('input');
  campoSenha.type = 'password';
  campoSenha.required = true;
  campoSenha.autocomplete = 'current-password';
  rotuloSenha.appendChild(campoSenha);
  formulario.appendChild(rotuloSenha);

  const mensagem = document.createElement('p');
  mensagem.className = 'login-mensagem';
  mensagem.setAttribute('role', 'status');
  formulario.appendChild(mensagem);

  const botoes = document.createElement('div');
  botoes.className = 'login-botoes';
  const botaoEntrar = document.createElement('button');
  botaoEntrar.type = 'submit';
  botaoEntrar.className = 'botao botao-primario';
  botaoEntrar.textContent = 'Entrar';
  const botaoCriar = document.createElement('button');
  botaoCriar.type = 'button';
  botaoCriar.className = 'botao';
  botaoCriar.textContent = 'Criar conta';
  botoes.appendChild(botaoEntrar);
  botoes.appendChild(botaoCriar);
  formulario.appendChild(botoes);

  // Desativa (ou reativa) os dois botões enquanto espera o Supabase.
  function esperar(esperando) {
    botaoEntrar.disabled = esperando;
    botaoCriar.disabled = esperando;
  }

  // Roda "acao" (entrar ou criarConta); em caso de erro mostra a mensagem.
  // Devolve true se deu certo.
  async function tentar(acao) {
    mensagem.textContent = '';
    esperar(true);
    try {
      await acao(campoEmail.value.trim(), campoSenha.value);
      return true;
    } catch (erro) {
      mensagem.textContent = mensagemDeErroDaConta(erro);
      return false;
    } finally {
      esperar(false);
    }
  }

  formulario.addEventListener('submit', async function (evento) {
    evento.preventDefault();
    if (botaoEntrar.disabled) return;
    if (await tentar(entrar)) janela.close();
  });

  botaoCriar.addEventListener('click', async function () {
    if (!formulario.reportValidity()) return; // e-mail ou senha vazios/inválidos
    if (await tentar(criarConta)) {
      // Continua desativado: clicar de novo gastaria o limite de e-mails do Supabase.
      botaoCriar.disabled = true;
      mensagem.textContent = 'Enviamos um link para seu e-mail. Clique nele e depois entre aqui.';
    }
  });

  if (!janela.open) janela.showModal();
  campoEmail.focus();
}

// Redesenha a área da conta no topo: botão Entrar, ou o e-mail e o botão Sair.
function desenharConta() {
  const area = document.getElementById('conta');
  area.textContent = '';
  const usuario = usuarioAtual();

  if (!usuario) {
    const botaoEntrar = document.createElement('button');
    botaoEntrar.type = 'button';
    botaoEntrar.className = 'botao';
    botaoEntrar.textContent = 'Entrar';
    botaoEntrar.addEventListener('click', function () { abrirLogin(); });
    area.appendChild(botaoEntrar);
    return;
  }

  const email = document.createElement('span');
  email.className = 'conta-email';
  email.textContent = usuario.email;
  area.appendChild(email);

  const botaoSair = document.createElement('button');
  botaoSair.type = 'button';
  botaoSair.className = 'botao';
  botaoSair.textContent = 'Sair';
  botaoSair.addEventListener('click', async function () {
    botaoSair.disabled = true;
    try {
      await sair();
      // O evento contaMudou redesenha a área.
    } catch (erro) {
      console.error('Não foi possível sair:', erro);
      botaoSair.disabled = false; // a pessoa pode tentar de novo
    }
  });
  area.appendChild(botaoSair);
}

document.addEventListener('contaMudou', desenharConta);
desenharConta();
