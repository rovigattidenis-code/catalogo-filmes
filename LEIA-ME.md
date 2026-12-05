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

## Créditos

- Dados de onde assistir: JustWatch
- Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
