teste('sem biblioteca, o login fica indisponível', () => {
  igual(loginDisponivel(), false);
  igual(usuarioAtual(), null);
});
teste('mensagemDeErroDaConta traduz os erros comuns', () => {
  igual(mensagemDeErroDaConta({ code: 'weak_password' }), 'A senha precisa ter pelo menos 6 caracteres.');
  igual(mensagemDeErroDaConta({ code: 'invalid_credentials' }), 'E-mail ou senha errados.');
  igual(mensagemDeErroDaConta({ code: 'email_not_confirmed' }), 'Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada.');
  igual(mensagemDeErroDaConta({ name: 'AuthRetryableFetchError' }), 'Sem internet. Tente de novo.');
  igual(mensagemDeErroDaConta(new TypeError('Failed to fetch')), 'Sem internet. Tente de novo.');
  igual(mensagemDeErroDaConta({ code: 'over_email_send_rate_limit' }), 'Muitos e-mails enviados. Espere alguns minutos e tente de novo.');
  igual(mensagemDeErroDaConta({ code: 'outra_coisa' }), 'Não foi possível entrar. Tente de novo.');
});
teste('trocarUsuario só avisa quando o id muda', () => {
  var sessao = { user: { id: 'u1', email: 'a@b.com' } };
  igual(trocarUsuario(sessao), true);
  igual(trocarUsuario(sessao), false);            // token renovado: mesmo usuário
  igual(usuarioAtual(), { id: 'u1', email: 'a@b.com' });
  igual(trocarUsuario(null), true);               // saiu
  igual(usuarioAtual(), null);
  igual(trocarUsuario(null), false);
});
