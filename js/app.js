// Ponto de entrada: carrega os dados, desenha as abas e a lista, e liga a edição.
import { SECOES, primeiraSecaoComItens, adicionarItem, atualizarItem, removerItem, mensagemCommit, outrasSecoes, resumoSecao, secaoVizinha } from './regras.js';
import { htmlSecao, htmlResumo, htmlTambem } from './render.js';
import { validarToken, lerDados, salvarMudanca, ErroChave } from './github.js';
import { abrirFormulario } from './formulario.js';

const $ = (sel) => document.querySelector(sel);

const CHAVE_TOKEN = 'hobbies-token';
const CHAVE_TEMA = 'hobbies-tema';

const estado = { itens: [], secao: 'filmes', token: lerGuardado(CHAVE_TOKEN), busca: '', animouInicio: false };

const ICONE_LUA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"/></svg>';
const ICONE_SOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/></svg>';

function lerGuardado(chave) {
  try { return localStorage.getItem(chave); } catch (e) { return null; }
}

function guardar(chave, valor) {
  try {
    if (valor === null) localStorage.removeItem(chave);
    else localStorage.setItem(chave, valor);
  } catch (e) { /* sem armazenamento: só não lembra */ }
}

let timerAviso = null;
function avisar(texto) {
  const aviso = $('#aviso');
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => { aviso.hidden = true; }, 3000);
}

function secaoDoEndereco() {
  const id = location.hash.slice(1);
  return SECOES.some(s => s.id === id) ? id : null;
}

// Desenha a aba atual. A lista entra em cascata só ao abrir a página e ao trocar de aba.
function mostrar(trocouDeAba = false) {
  const anterior = SECOES.findIndex(s => s.id === estado.secao);
  estado.secao = secaoDoEndereco() ?? primeiraSecaoComItens(estado.itens);
  const secao = SECOES.find(s => s.id === estado.secao);
  document.body.dataset.secao = secao.id;
  document.querySelectorAll('.abas button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.secao === secao.id)));

  const resumo = resumoSecao(estado.itens, secao.id);
  $('#resumo').innerHTML = resumo.total ? htmlResumo(resumo, secao.id) : '';
  $('#resumo').hidden = !resumo.total;

  $('#lista').innerHTML = htmlSecao(estado.itens, secao.id, { logado: Boolean(estado.token), busca: estado.busca });
  const primeiraVez = !estado.animouInicio && estado.itens.length > 0;
  const lista = $('#lista .lista');
  if (lista && (trocouDeAba || primeiraVez)) lista.classList.add('animar');
  if (lista && trocouDeAba) {
    const lado = SECOES.indexOf(secao) > anterior ? 1 : -1;
    lista.style.setProperty('--dx', `${lado * 28}px`);
    lista.style.setProperty('--dy', '0px');
  }
  if (trocouDeAba) girarEstrela();
  if (estado.itens.length) estado.animouInicio = true;

  const tambem = htmlTambem(outrasSecoes(estado.itens, estado.busca, secao.id));
  $('#tambem').innerHTML = tambem;
  $('#tambem').hidden = !tambem;
  $('#busca').placeholder = `Buscar em ${secao.nome}`;
  $('#limpar-busca').hidden = !estado.busca;

  $('#adicionar').hidden = !estado.token;
  $('#entrar').textContent = estado.token ? 'Sair' : 'Entrar';
  posicionarIndicador(); // no fim: a lista nova pode mudar a barra de rolagem e a largura
}

// Põe o sublinhado embaixo da aba ativa. Só desliza depois da primeira vez.
function posicionarIndicador() {
  const ativa = $('.abas button[aria-selected="true"]');
  const linha = $('.abas .indicador');
  if (!ativa || !linha) return;
  linha.style.width = `${ativa.offsetWidth}px`;
  linha.style.transform = `translate(${ativa.offsetLeft}px, ${ativa.offsetTop + ativa.offsetHeight - 2}px)`;
  if (!$('.abas').classList.contains('pronto')) {
    void linha.offsetWidth;
    $('.abas').classList.add('pronto');
  }
}

function girarEstrela() {
  const estrela = $('.orn');
  estrela.classList.remove('girar');
  void estrela.getBoundingClientRect();
  estrela.classList.add('girar');
}

// No celular, passar o dedo pro lado troca de aba.
function ligarDeslizar() {
  let inicio = null;
  document.addEventListener('touchstart', (e) => {
    const toque = e.touches[0];
    const livre = e.touches.length === 1 && !e.target.closest?.('input, dialog') && !document.querySelector('dialog[open]');
    inicio = livre ? { x: toque.clientX, y: toque.clientY, t: Date.now() } : null;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!inicio) return;
    const toque = e.changedTouches[0];
    const dx = toque.clientX - inicio.x;
    const dy = toque.clientY - inicio.y;
    const rapido = Date.now() - inicio.t < 700;
    inicio = null;
    if (!rapido || Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const vizinha = secaoVizinha(estado.secao, dx < 0 ? 1 : -1);
    if (vizinha) location.hash = vizinha;
  }, { passive: true });
}

function montarAbas() {
  $('.abas').innerHTML = SECOES.map(s => `<button type="button" role="tab" data-secao="${s.id}">${s.nome}</button>`).join('')
    + '<span class="indicador" aria-hidden="true"></span>';
  $('.abas').addEventListener('click', (e) => {
    const botao = e.target.closest('button[data-secao]');
    if (botao) location.hash = botao.dataset.secao;
  });
  window.addEventListener('hashchange', () => mostrar(true));
  window.addEventListener('resize', posicionarIndicador);
  document.fonts?.ready.then(posicionarIndicador);
}

function ligarBusca() {
  const campo = $('#busca');
  let timerAnuncio = null;
  // Leitor de tela ouve só quantos acharam, não a lista inteira a cada tecla.
  const anunciar = () => {
    clearTimeout(timerAnuncio);
    timerAnuncio = setTimeout(() => {
      const qtd = document.querySelectorAll('#lista li.item').length;
      $('#anuncio').textContent = !estado.busca.trim() ? ''
        : qtd ? `${qtd} ${qtd === 1 ? 'resultado' : 'resultados'}` : $('#lista .vazio')?.textContent ?? '';
    }, 500);
  };
  const buscar = () => {
    estado.busca = campo.value;
    mostrar();
    anunciar();
  };
  const limpar = () => {
    campo.value = '';
    buscar();
  };
  campo.addEventListener('input', buscar);
  campo.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && campo.value) {
      e.preventDefault();
      limpar();
    }
  });
  $('#limpar-busca').addEventListener('click', () => {
    limpar();
    campo.focus();
  });
  $('#tambem').addEventListener('click', (e) => {
    const botao = e.target.closest('button[data-ir]');
    if (!botao) return;
    location.hash = botao.dataset.ir;
    campo.focus(); // o botão some ao redesenhar; o foco volta pra busca
  });
  // Tecla / vai direto pra busca (fora de campos e diálogos).
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    campo.focus();
  });
}

function aplicarTema(tema, salvar) {
  document.documentElement.dataset.theme = tema;
  $('#tema').innerHTML = tema === 'dark' ? `${ICONE_SOL} Tema claro` : `${ICONE_LUA} Tema escuro`;
  if (salvar) guardar(CHAVE_TEMA, tema);
}

// Visitante: lê o arquivo publicado.
async function carregarPublico() {
  try {
    const resposta = await fetch('dados.json?t=' + Date.now(), { cache: 'no-store' });
    if (!resposta.ok) throw new Error(String(resposta.status));
    estado.itens = (await resposta.json()).itens;
    mostrar();
  } catch (e) {
    $('#lista').innerHTML = '<p class="vazio">Não consegui carregar a lista. Recarregue a página.</p>';
  }
}

// Dono: lê pela API, que já tem as últimas gravações.
async function carregar() {
  if (estado.token) {
    try {
      estado.itens = (await lerDados(estado.token)).dados.itens;
      mostrar();
      return;
    } catch (e) {
      if (e instanceof ErroChave) {
        sair();
        avisar(e.message);
        return;
      }
    }
  }
  await carregarPublico();
}

function sair() {
  estado.token = null;
  guardar(CHAVE_TOKEN, null);
  mostrar();
  carregarPublico();
}

async function gravar(mudanca, mensagem, textoAviso) {
  const dados = await salvarMudanca(estado.token, mudanca, mensagem);
  estado.itens = dados.itens;
  mostrar();
  avisar(textoAviso);
}

function abrirEditor(item) {
  abrirFormulario({
    item,
    secaoAtual: estado.secao,
    aoSalvar: async (novo) => {
      const acao = item ? 'atualizar' : 'adicionar';
      await gravar(d => (item ? atualizarItem(d, novo) : adicionarItem(d, novo)), mensagemCommit(acao, novo), 'Salvo.');
      if (novo.secao !== estado.secao) location.hash = novo.secao;
    },
    aoExcluir: (alvo) => gravar(d => removerItem(d, alvo.id), mensagemCommit('remover', alvo), 'Excluído.'),
  });
}

function ligarEntrar() {
  const dialogo = $('#dialogo-entrar');
  const form = $('#form-entrar');
  const erro = form.querySelector('.erro');
  const confirmar = $('#confirmar-entrar');
  const mostrarErro = (texto) => { erro.textContent = texto; erro.hidden = false; };

  $('#entrar').addEventListener('click', () => {
    if (estado.token) {
      sair();
      return;
    }
    form.reset();
    erro.hidden = true;
    dialogo.showModal();
  });
  $('#cancelar-entrar').addEventListener('click', () => dialogo.close());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const token = $('#campo-token').value.trim();
    if (!token) {
      mostrarErro('Cole a chave pra entrar.');
      return;
    }
    erro.hidden = true;
    confirmar.disabled = true;
    confirmar.textContent = 'Conferindo…';
    const valido = await validarToken(token);
    confirmar.disabled = false;
    confirmar.textContent = 'Entrar';
    if (!valido) {
      mostrarErro('Essa chave não funcionou. Confira se ela tem acesso ao repositório hobbies.');
      return;
    }
    guardar(CHAVE_TOKEN, token);
    estado.token = token;
    dialogo.close();
    mostrar();
    avisar('Pronto, agora dá pra editar.');
    carregar();
  });
}

montarAbas();
ligarBusca();
ligarDeslizar();
ligarEntrar();
aplicarTema(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light', false);
$('#tema').addEventListener('click', () => aplicarTema(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark', true));
$('#adicionar').addEventListener('click', () => abrirEditor(null));
$('#lista').addEventListener('click', (e) => {
  const botao = e.target.closest('button.editar');
  if (!botao) return;
  const item = estado.itens.find(i => i.id === botao.dataset.id);
  if (item) abrirEditor(item);
});
carregar();
