# Verificação manual: Login e listas

Os testes automáticos já passam. Esta lista cobre o que só dá para testar com um projeto
Supabase de verdade e um navegador. Faça tudo **antes** de juntar a branch `login-listas` na `main`.

## 0. Preparar
- [ ] Por segurança, no site **atual** (aba "Meus filmes"), clique em **Exportar minha lista** e guarde o arquivo.
- [ ] Siga a seção **"Login (Supabase)"** do `LEIA-ME.md`: crie o projeto, rode o `supabase/criar-tabela.sql`, ponha o **Site URL** e preencha `SUPABASE_URL` e `SUPABASE_CHAVE` no `config.js`.

## 1. Sem login
- [ ] Catálogo, busca, vitrine "Em alta" e detalhe do filme funcionam.
- [ ] No detalhe, clicar em 👍 ou em **+ Quero assistir** abre o login com "Entre para salvar seus filmes". A janela de login abre **por cima** do detalhe, e Esc fecha só o login.
- [ ] As abas Quero assistir e Assistido mostram "Entre para ver sua lista". Sugestões mostra a vitrine e o convite para entrar.

## 2. Conta
- [ ] Criar conta com uma senha de 3 letras mostra "A senha precisa ter pelo menos 6 caracteres."
- [ ] Criar uma conta válida mostra a mensagem do link, e o botão "Criar conta" fica desligado.
- [ ] Entrar antes de confirmar mostra a mensagem de confirmar o e-mail.
- [ ] O link do e-mail abre o site publicado já logado, ou você entra em seguida. O topo mostra o e-mail e **Sair**.
- [ ] Ao recarregar a página, você continua logado. Ao clicar em **Sair**, volta a aparecer **Entrar**.

## 3. Listas
- [ ] Marque 👍 e depois ❤️. O filme aparece em "❤️ Favoritos" e não aparece em "👍 Gostei".
- [ ] Clique em **+ Quero assistir** nesse filme. Ele sai de Assistido, aparece em Quero assistir, e o ❤️ fica desligado.
- [ ] **Remover**, **Trocar** e ❤️ nos cartões funcionam.
- [ ] Duplo clique rápido em 👍 marca o filme uma vez só.
- [ ] Um filme em Quero assistir não aparece nos grupos "Porque você gostou de…".
- [ ] Em outro navegador, ao entrar na mesma conta, aparece a mesma lista.
- [ ] Ao sair e entrar com uma **segunda conta**, a lista da primeira não aparece nem por um instante.

## 4. Sem internet (DevTools → Network → Offline)
- [ ] Marcar um filme mostra "Não foi possível salvar. Verifique sua internet." e nada muda.
- [ ] Recarregar logado mostra o erro de carregar com "Tentar de novo", nunca uma lista vazia.

## 5. Lista antiga
- [ ] Na aba Assistido, clique em **Baixar lista antiga deste navegador** e depois em **Importar lista** com esse arquivo. Os filmes entram como assistidos.
- [ ] Importe o mesmo arquivo de novo: o total não muda.

## 6. Segurança (console do navegador, logado na conta 2)
- [ ] `await clienteSupabase.from('filmes_usuario').select('*')`: só aparecem linhas da conta 2.
- [ ] `await clienteSupabase.from('filmes_usuario').insert({ user_id: '<id da conta 1>', filme_id: 1, titulo: 'x', status: 'quero' })`: volta um erro.

## 7. Visual
- [ ] As abas aparecem na ordem Sugestões, Catálogo, **Quero assistir**, **Assistido**, com as duas últimas em vermelho.
- [ ] No celular (DevTools, 360px), logado e deslogado, o topo não cobre o começo das abas, e as abas quebram de linha sem cobrir **Entrar**/**Sair**.

## 8. Publicar
- [ ] Faça commit e push do `config.js` com as chaves e junte a branch na `main`. O site do GitHub Pages passa a ter login.
