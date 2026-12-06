# Catálogo de Filmes

App local para descobrir filmes, ver onde assistir e guardar sua lista. Feito só com HTML, CSS e JavaScript: não precisa instalar nada.

## Como usar

1. Crie uma conta gratuita em https://www.themoviedb.org (TMDB).
2. Entre em **Configurações → API** e copie a **Chave da API** (em inglês, *API Key*): é a chave **curta**. Não use o **Token de Leitura da API**, que é bem longo: com ele o app mostra "chave inválida".
3. Copie o arquivo `config.exemplo.js` para `config.js` e cole a chave no lugar de `COLE_SUA_CHAVE_AQUI`.
   - O arquivo precisa se chamar exatamente `config.js`. O Windows pode esconder as extensões e deixar o nome errado, como `config.js.js` ou `config.exemplo - Copia.js`. Para ver as extensões, abra o Explorador de Arquivos e vá em **Exibir → Mostrar → Extensões de nomes de arquivos**.
4. Abra o `index.html` com dois cliques.
5. Para rodar os testes, abra o `testes.html` com dois cliques.

Os testes também rodam no terminal com `node testes/rodar.js` (opcional).

## Login (Supabase)

O login e as listas (Quero assistir, Assistido e Favoritos) usam o Supabase, gratuito. Sem esta configuração o app abre normalmente, só sem login.

1. Crie uma conta em https://supabase.com e um projeto novo (**New project**).
2. Abra **SQL Editor**, cole o conteúdo do arquivo `supabase/criar-tabela.sql` e clique em **Run**.
3. Em **Authentication → URL Configuration → Site URL**, coloque o endereço do app no GitHub Pages: `https://rovigattidenis-code.github.io/catalogo-filmes/` (confirme o endereço no repositório, em **Settings → Pages**).
4. Em **Project Settings → API**, copie a **Project URL** e a chave **anon / publishable** e cole no `config.js`, em `SUPABASE_URL` e `SUPABASE_CHAVE`. Nunca use a chave `service_role`.
5. Depois de preencher o `config.js`, faça commit e push dele: o site publicado no GitHub Pages só recebe as chaves assim. A chave anon/publishable foi feita para ser pública; quem protege os dados é a RLS (as regras criadas pelo `supabase/criar-tabela.sql`). Nunca coloque a chave `service_role` nesse arquivo.

**Ordem para publicar:** configure o Supabase e o `config.js` ANTES de publicar esta versão. Se publicar antes, quem visitar o site não conseguirá salvar seus filmes.

**E-mails:** o envio de e-mails embutido do Supabase permite só alguns por hora. Se ao criar a conta aparecer um aviso para esperar, espere um pouco e tente de novo.

**Trazer a lista antiga:** na aba Assistido, clique em "Baixar lista antiga deste navegador" (no mesmo navegador onde você usava o app antes), depois clique em Entrar e, por fim, em "Importar lista".

## Créditos

- Dados de onde assistir: JustWatch
- Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
