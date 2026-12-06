# Login, "Quero assistir", "Assistido" e Favoritos — Design

Data: 2026-12-06

## Intenção e porquê

O app (Catálogo de Filmes, HTML + CSS + JS puro) já está publicado no GitHub
(`rovigattidenis-code/catalogo-filmes`) e é usado pela internet. O usuário quer
**aprender a fazer um login de verdade**, com e-mail e senha, e usar esse login para
guardar as listas de filmes de cada pessoa na nuvem.

O sucesso continua sendo **o usuário entender o que foi feito**. O código precisa
seguir legível para um iniciante, com comentários em português onde a ideia não for óbvia.

Este design **muda uma decisão do design original** (`2026-12-05-catalogo-filmes-design.md`),
que deixava login e contas fora do escopo. Agora o login entra, e as listas passam do
navegador (`localStorage`) para o Supabase.

## Objetivos

1. Criar conta, entrar e sair com **e-mail e senha**.
2. Marcar um filme como **Quero assistir**.
3. Marcar um filme como **Assistido**, com 👍 gostei / 👎 não gostei (como hoje).
4. **Favoritar** (❤️) filmes assistidos.
5. Duas abas novas no topo, **"Quero assistir"** e **"Assistido"**, ao lado de "Catálogo",
   em **vermelho** (pedido do usuário).
6. As listas ficam na conta: a pessoa vê os mesmos filmes em qualquer computador ou navegador.

## Fora do escopo (nesta versão)

- "Esqueci minha senha", trocar e-mail ou senha, e apagar a conta.
- Login com Google, GitHub ou outros serviços.
- Ver as listas de outras pessoas ou compartilhar listas.
- Passar automaticamente a lista antiga do `localStorage` para a conta. Quem tiver uma
  lista antiga usa **Exportar** antes e **Importar** depois de entrar (veja abaixo).

## O que faria o projeto fracassar (mesmo funcionando)

- Um usuário conseguir ler ou mudar os filmes de outro usuário.
- Código complexo demais para um iniciante ler.
- Exigir npm, build ou ferramentas instaladas para rodar.
- Quebrar o que já funciona sem login: Catálogo, vitrine "Em alta" e detalhe do filme.

## Restrições

- Continua **HTML + CSS + JS puro**, sem npm, sem build e sem módulos ES (`type="module"`).
- A biblioteca do Supabase entra por um `<script>` comum de CDN, na versão UMD de
  `@supabase/supabase-js@2`, que cria a variável global `supabase`.
- `config.js` ganha `SUPABASE_URL` e `SUPABASE_CHAVE` (a chave **pública** `anon`/publishable).
  Essa chave pode ficar visível no site. A proteção dos dados vem das regras de
  segurança do banco (RLS), **nunca** da chave escondida. A chave `service_role`
  **nunca** entra no código. Atualizar também o `config.exemplo.js` e o `LEIA-ME.md`.
- Os testes do terminal (`node testes/rodar.js`) e o `testes.html` continuam funcionando.
  Eles não chamam o Supabase de verdade.

## Abordagens consideradas

| Abordagem | Vantagem | Desvantagem |
|---|---|---|
| Firebase | Menos conceitos novos, muitos tutoriais em português | Banco de "documentos", menos útil para aprender SQL |
| **Supabase** ✅ escolhida pelo usuário | Banco de tabelas com SQL, conhecimento muito usado no mercado; funciona com `<script>` comum | Mais conceitos de uma vez (SQL, políticas de segurança por linha); menos material em português |
| Servidor próprio (Node + banco) | Ensina tudo "por baixo do capô" | Exige instalar ferramentas e hospedar um servidor; o GitHub Pages não roda servidor. Descartado |

**Por que Supabase (palavras do usuário):** o curso que ele está fazendo usa o Supabase.
Então o código deve seguir o jeito "padrão" do Supabase (o cliente `supabase-js`, a tabela
criada em SQL e as políticas RLS), para o usuário reconhecer o que vê nas aulas.

## Quem não está logado (decisão do usuário: opção "a")

- **Pode** navegar no Catálogo, buscar, abrir o detalhe do filme e ver a vitrine "Em alta".
- **Não pode** salvar filmes. No detalhe, os botões de salvar aparecem, mas ao clicar
  abrem a janela de login com a frase "Entre para salvar seus filmes".
- As abas **Quero assistir** e **Assistido** aparecem para todos. Sem login, mostram
  "Entre para ver sua lista" e um botão **Entrar**.
- A aba **Sugestões** mostra a vitrine "Em alta". Onde hoje ficam os grupos "Porque você
  gostou de…", aparece um convite para entrar. Com login e sem nenhum 👍, a mensagem
  continua sendo a de hoje.

## Telas

### Topo

```
[logo]   Sugestões   Catálogo   Quero assistir   Assistido          [Entrar]
                                ^^^^^^^^^^^^^^   ^^^^^^^^^     ou  ana@…  [Sair]
                                  (vermelho)     (vermelho)
```

- Ordem das abas: **Sugestões, Catálogo, Quero assistir, Assistido**. A aba
  "Meus filmes" deixa de existir e vira "Assistido".
- "Quero assistir" e "Assistido" usam o vermelho da paleta (`--vermelho: #e50914`), por
  exemplo no texto ou no fundo do botão da aba. O tom exato e o estado ativo ficam com
  quem construir, desde que as duas se destaquem das outras abas.
- À direita: o botão **Entrar** ou, com login, o e-mail da pessoa e o botão **Sair**.
- Sugestões continua sendo a aba inicial.

### Janela de login (um `<dialog>`, como o detalhe do filme)

- Campos de **e-mail** e **senha**, e dois botões: **Entrar** e **Criar conta**.
- Mensagens em português para os erros comuns: senha curta (mínimo de 6 caracteres,
  o padrão do Supabase), e-mail ou senha errados, e-mail ainda não confirmado, e falta de internet.
- **Confirmação de e-mail ligada** (o padrão do Supabase). Depois de criar a conta, a janela
  mostra: "Enviamos um link para seu e-mail. Clique nele e depois entre aqui."
- A sessão fica salva no navegador, que é o comportamento padrão do supabase-js. Quem já
  entrou continua logado ao reabrir o site.

### Detalhe do filme (janela que já existe)

Com login, os botões viram:

```
[ + Quero assistir ]   [ 👍 Assisti e gostei ]   [ 👎 Assisti e não gostei ]   [ ❤️ ]
```

- **+ Quero assistir:** liga e desliga. Se o filme estava como assistido, ele sai de
  Assistido (e perde o favorito).
- **👍 / 👎:** marca como assistido com a avaliação, como hoje. Clicar no que já está ativo
  desmarca: o filme sai de Assistido e perde o favorito. Se o filme estava em Quero
  assistir, ele sai de lá.
- **❤️ Favorito:** só aparece (ou só fica ativo) quando o filme está assistido.
- Um filme está em **um estado só por vez**: nada, Quero assistir ou Assistido.

### Aba Quero assistir

- Grade de cartões, os mais recentes primeiro.
- Cada cartão tem o botão **Remover**. Para marcar como assistido, a pessoa abre o detalhe.

### Aba Assistido (substitui "Meus filmes")

- Seções nesta ordem: **❤️ Favoritos**, **👍 Gostei** e **👎 Não gostei**. Um favorito
  aparece só na seção ❤️ Favoritos, para não repetir.
- Botões dos cartões: **Trocar** (👍↔👎), **Remover** e ❤️ (liga e desliga).
- Os botões **Exportar minha lista** e **Importar lista** continuam aqui e funcionam
  com a conta (veja abaixo).

## Dados no Supabase

Uma tabela só, `filmes_usuario`. O SQL completo fica num arquivo do repositório,
`supabase/criar-tabela.sql`, comentado em português, para o usuário colar no editor SQL
do Supabase.

| Coluna | Tipo | Observação |
|---|---|---|
| `user_id` | `uuid` | dono, referencia `auth.users(id)`, padrão `auth.uid()` |
| `filme_id` | `integer` | id do TMDB |
| `titulo` | `text` | |
| `poster` | `text` | pode ser nulo |
| `ano` | `text` | |
| `status` | `text` | `'quero'` ou `'assistido'` (com `check`) |
| `avaliacao` | `text` | `'gostei'`, `'naoGostei'` ou nulo; obrigatório quando `status = 'assistido'` |
| `favorito` | `boolean` | padrão `false`; só pode ser `true` quando assistido |
| `data` | `timestamptz` | última mudança (usada na ordem e na importação) |

- Chave primária: `(user_id, filme_id)`. Assim, um filme aparece uma vez por pessoa.
- **RLS ligado** com políticas de `select`, `insert`, `update` e `delete`, todas com
  `user_id = auth.uid()`. É isso que impede uma pessoa de ver os filmes de outra.
- Desmarcar tudo (nem quero, nem assistido) **apaga a linha**.

## Como o código muda

- **`js/conta.js` (novo):** cria o cliente do Supabase, faz entrar, criar conta e sair,
  diz quem está logado e avisa as outras partes quando o login muda (evento `contaMudou`).
- **`js/armazenamento.js`:** a lista passa a vir do Supabase. Ao entrar, o app busca todas
  as linhas da pessoa **uma vez** e guarda numa lista na memória. As leituras
  (`avaliacaoDe`, a lista das abas, as sugestões) usam essa lista, então continuam rápidas e
  não precisam esperar. Cada mudança é gravada no Supabase (com `upsert` ou `delete`).
  A tela só muda depois que o Supabase confirmar. Se a gravação falhar, aparece "Não foi
  possível salvar. Verifique sua internet." e nada muda. Isso substitui o aviso de
  "armazenamento cheio".
- **Funções puras** (sem Supabase), para poder testar no terminal: as regras de transição
  de estado (marcar quero, marcar assistido, favoritar, desmarcar), `listaEhValida` e
  `juntarListas` adaptadas ao novo formato, e a conversão entre a linha do banco e o
  formato usado nas telas.
- **Sugestões:** usam só os itens `status = 'assistido'` (os 👍 e 👎), como hoje.
  Quero assistir e favoritos não mudam as sugestões nesta versão. Filmes em "Quero
  assistir" **também saem dos grupos "Porque você gostou de…"**, porque a pessoa já os conhece.
  **Decisão minha:** a vitrine "Em alta" (destaque e Top 10) continua mostrando todos os
  filmes, inclusive os marcados, como hoje. Ela mostra o que está em alta, não sugestões pessoais.
- **Filtro "Só nota 8+" (decisão minha):** continua como está. Fica salvo no navegador
  (`filtroNota8`), não na conta, e aparece para todos, com ou sem login, porque também
  filtra a vitrine "Em alta". No estado "convite para entrar" da aba Sugestões, ele
  continua valendo para a vitrine.
- **Falha ao carregar a lista depois de entrar (decisão minha):** nunca mostrar a lista
  vazia como se a pessoa não tivesse filmes. As abas Quero assistir, Assistido e os grupos de
  Sugestões mostram "Não foi possível carregar sua lista. Verifique sua internet." com o
  botão **Tentar de novo** (o mesmo padrão de `mostrarErro`). Enquanto a lista não carregar,
  os botões de salvar do detalhe ficam desativados.
- **`js/tela-meus-filmes.js`:** vira a tela Assistido. Criar uma tela nova para Quero
  assistir, reaproveitando o cartão e a grade.
- **Sair:** limpa a lista da memória e redesenha as abas no estado "sem login".

## Exportar e importar

- **Exportar** baixa a lista da conta inteira (quero e assistido), no novo formato.
- **Importar** aceita **o formato novo e o formato antigo** (o `meus-filmes.json` de hoje,
  em que todo item vira assistido com a avaliação que tinha). A regra continua a mesma:
  juntar, sem nunca apagar, e vence a `data` mais recente. Um arquivo inválido é recusado e
  nada muda.
- É assim que o usuário leva a lista antiga do navegador para a conta.

## Configuração do Supabase (vai para o LEIA-ME)

1. Criar uma conta e um projeto gratuitos em supabase.com.
2. Rodar `supabase/criar-tabela.sql` no editor SQL.
3. Em **Authentication → URL Configuration**, pôr o endereço do site publicado no GitHub
   Pages como **Site URL**, para o link de confirmação do e-mail voltar ao site.
4. Copiar a **Project URL** e a chave **anon/publishable** para o `config.js`.

## Testes

- Testes automáticos (`node testes/rodar.js` e `testes.html`) cobrem as funções puras:
  transições de estado, validação, junção e conversão de formatos (incluindo o formato antigo).
- O resto se testa à mão, com uma lista de verificação no plano: criar conta, confirmar o
  e-mail, entrar, marcar filmes, sair, entrar em outro navegador e ver a mesma lista, e
  tentar ler os dados de outra conta (precisa falhar).

## Deixado para quem for construir

- Detalhes visuais das abas vermelhas, da janela de login e do botão ❤️.
- Versão exata da biblioteca na CDN, desde que seja a v2 fixada (não `latest`).
- Nome das funções e divisão interna dos arquivos, desde que o código siga o estilo atual.
- Como mostrar "Carregando sua lista…" logo depois de entrar.
