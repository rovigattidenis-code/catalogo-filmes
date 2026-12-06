// ---------- Vitrine: destaque do topo e Top 10 (aparecem só na aba Sugestões) ----------

// Cria um botão com o recorte de uma cena do filme (uma "peça" do mosaico).
function criarPecaDoMosaico(filme) {
  const peca = document.createElement('button');
  peca.className = 'peca';
  peca.setAttribute('aria-label', 'Ver detalhes de ' + filme.title);
  const imagem = document.createElement('img');
  imagem.src = urlImagem(filme.backdrop_path, 'w300');
  imagem.alt = '';
  peca.appendChild(imagem);
  peca.addEventListener('click', function () { abrirDetalhe(filme.id); });
  return peca;
}

// O grande destaque: imagem do filme mais popular (que tenha imagens) com a grade de mosaico por cima.
// posicao: lugar do filme na lista de mais populares (1 = o mais popular).
// outros: filmes cujas cenas aparecem nas casas da grade.
function criarDestaque(filme, posicao, outros) {
  const destaque = document.createElement('div');
  destaque.className = 'destaque';

  const fundo = document.createElement('img');
  fundo.className = 'destaque-fundo';
  fundo.src = urlImagem(filme.backdrop_path, 'original');
  fundo.alt = '';
  destaque.appendChild(fundo);

  // A grade (as linhas finas) e as peças com cenas de outros filmes.
  const mosaico = document.createElement('div');
  mosaico.className = 'mosaico';
  outros.forEach(function (outro) { mosaico.appendChild(criarPecaDoMosaico(outro)); });
  destaque.appendChild(mosaico);

  const texto = document.createElement('div');
  texto.className = 'destaque-texto';

  const selo = document.createElement('p');
  selo.className = 'destaque-selo';
  // O selo mostra a posição real: se o nº 1 não tem imagens, o destaque é o próximo da lista.
  if (posicao <= 10) {
    const etiqueta = document.createElement('span');
    etiqueta.className = 'selo-top';
    etiqueta.textContent = 'Top 10';
    selo.append(etiqueta, ' ');
  }
  selo.append('Nº ' + posicao + ' no streaming hoje');
  texto.appendChild(selo);

  const titulo = document.createElement('h2');
  titulo.className = 'destaque-titulo';
  if (filme.title.length > 18) titulo.classList.add('longo'); // nomes compridos ficam menores
  titulo.textContent = filme.title;
  texto.appendChild(titulo);

  const info = document.createElement('p');
  info.className = 'destaque-info';
  const ano = (filme.release_date || '').slice(0, 4);
  [ano, formatarNota(filme.vote_average)].forEach(function (parte) {
    if (!parte) return;
    const item = document.createElement('span');
    item.textContent = parte;
    info.appendChild(item);
  });
  texto.appendChild(info);

  const sinopse = document.createElement('p');
  sinopse.className = 'destaque-sinopse';
  sinopse.textContent = filme.overview || 'Sem sinopse disponível.';
  texto.appendChild(sinopse);

  const botao = document.createElement('button');
  botao.className = 'botao botao-primario';
  botao.textContent = 'Ver detalhes';
  botao.addEventListener('click', function () { abrirDetalhe(filme.id); });
  texto.appendChild(botao);

  destaque.appendChild(texto);
  return destaque;
}

// Marca que o botão do filtro tinha o foco quando foi clicado (a vitrine é redesenhada e o foco se perderia).
let devolverFocoAoFiltro = false;

// Cabeçalho do Top 10: título + botão "Só nota 8+".
function criarCabecalhoTop10(filtroLigado) {
  const cabecalho = document.createElement('div');
  cabecalho.className = 'top10-cabecalho';

  const titulo = document.createElement('h2');
  titulo.textContent = filtroLigado ? 'Top 10 com nota 8+ no streaming hoje' : 'Top 10 no streaming hoje';
  cabecalho.appendChild(titulo);

  const botaoFiltro = document.createElement('button');
  botaoFiltro.className = 'botao botao-filtro-nota';
  botaoFiltro.textContent = 'Só nota 8+';
  botaoFiltro.setAttribute('aria-pressed', filtroLigado ? 'true' : 'false');
  botaoFiltro.addEventListener('click', function () {
    const novo = !lerFiltroNota(); // usa o valor salvo, não o de quando o botão foi desenhado
    botaoFiltro.setAttribute('aria-pressed', String(novo)); // reage na hora
    devolverFocoAoFiltro = document.activeElement === botaoFiltro;
    salvarFiltroNota(novo); // se não salvar, o filtro vale só até recarregar a página
    document.dispatchEvent(new Event('filtroNotaMudou'));
  });
  cabecalho.appendChild(botaoFiltro);
  return cabecalho;
}

// Fileira "Top 10" com os números grandes ao lado de cada pôster.
function criarTop10(filmes, filtroLigado) {
  const bloco = document.createElement('div');
  bloco.className = 'grupo-sugestoes top10';
  bloco.appendChild(criarCabecalhoTop10(filtroLigado));

  if (filtroLigado && filmes.length === 0) {
    const vazio = document.createElement('p');
    vazio.className = 'nota-filtros';
    vazio.textContent = 'Nenhum filme em alta com nota acima de 8 agora.';
    bloco.appendChild(vazio);
  }

  const fileira = document.createElement('ol');
  fileira.className = 'fileira';
  filmes.forEach(function (filme, posicao) {
    const item = document.createElement('li');
    item.className = 'top-item';
    const numero = document.createElement('span');
    numero.className = 'top-numero';
    numero.setAttribute('aria-hidden', 'true'); // a lista <ol> já informa a posição
    numero.textContent = posicao + 1;
    item.append(numero, criarCartaoFilme(filme));
    fileira.appendChild(item);
  });
  bloco.appendChild(fileira);
  return bloco;
}

// Busca os filmes em alta e monta a vitrine.
let numeroDaVitrine = 0; // sobe a cada desenho; resposta antiga é descartada

async function renderizarVitrine() {
  const numero = ++numeroDaVitrine;
  const vitrine = document.getElementById('vitrine');
  const ligado = lerFiltroNota();
  const devolverFoco = devolverFocoAoFiltro; // só quem foi disparado pelo botão devolve o foco
  devolverFocoAoFiltro = false;
  // Depois de redesenhar, volta o foco para o botão novo (o antigo saiu da tela).
  function devolverFocoSeNecessario() {
    if (!devolverFoco) return;
    const botao = vitrine.querySelector('.botao-filtro-nota');
    if (botao) botao.focus();
  }
  try {
    const filmes = await obterEmAlta({ soNotaAlta: ligado });
    if (numero !== numeroDaVitrine) return; // chegou atrasado: descarta
    const comImagens = filmes.filter(function (f) { return f.backdrop_path && f.poster_path; });
    // Sem filtro e sem filmes com imagens: não desenha nada (e limpa um Top 10 filtrado que sobrou).
    if (!ligado && comImagens.length === 0) {
      vitrine.textContent = '';
      return;
    }
    vitrine.textContent = '';
    if (comImagens.length > 0) {
      const posicao = filmes.indexOf(comImagens[0]) + 1;
      vitrine.appendChild(criarDestaque(comImagens[0], posicao, comImagens.slice(1, 6)));
    }
    // Com o filtro ligado o Top 10 sempre aparece (mesmo vazio), para dar para desligar.
    vitrine.appendChild(criarTop10(filmes.slice(0, 10), ligado));
    devolverFocoSeNecessario();
  } catch (erro) {
    if (numero !== numeroDaVitrine) return;
    const caixa = document.createElement('div');
    caixa.className = 'vitrine-erro';
    vitrine.textContent = '';
    // Com o filtro ligado, o cabeçalho com o botão fica acima do erro para dar para desligar.
    if (ligado) vitrine.appendChild(criarCabecalhoTop10(true));
    vitrine.appendChild(caixa);
    mostrarErro(caixa, erro, renderizarVitrine);
    devolverFocoSeNecessario();
  }
}

// Ligou ou desligou o filtro de nota 8+: redesenha a vitrine.
document.addEventListener('filtroNotaMudou', function () {
  renderizarVitrine();
});
