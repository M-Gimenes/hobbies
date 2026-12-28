// Ponto de entrada: carrega os dados, desenha as abas e a lista, e liga a edição.
import { SECOES, primeiraSecaoComItens, adicionarItem, atualizarItem, removerItem, mensagemCommit } from './regras.js';
import { htmlSecao, htmlEscala } from './render.js';
import { validarToken, lerDados, salvarMudanca, ErroChave } from './github.js';
import { abrirFormulario } from './formulario.js';

const $ = (sel) => document.querySelector(sel);

const CHAVE_TOKEN = 'hobbies-token';
const CHAVE_TEMA = 'hobbies-tema';

const estado = { itens: [], secao: 'filmes', token: lerGuardado(CHAVE_TOKEN) };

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

function mostrar() {
  estado.secao = secaoDoEndereco() ?? primeiraSecaoComItens(estado.itens);
  document.querySelectorAll('.abas button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.secao === estado.secao)));
  $('#lista').innerHTML = htmlSecao(estado.itens, estado.secao, { logado: Boolean(estado.token) });
  $('#adicionar').hidden = !estado.token;
  $('#entrar').textContent = estado.token ? 'Sair' : 'Entrar';
}

function montarAbas() {
  $('.abas').innerHTML = SECOES.map(s => `<button type="button" role="tab" data-secao="${s.id}">${s.nome}</button>`).join('');
  $('.abas').addEventListener('click', (e) => {
    const botao = e.target.closest('button[data-secao]');
    if (botao) location.hash = botao.dataset.secao;
  });
  window.addEventListener('hashchange', mostrar);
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
ligarEntrar();
$('#escala').innerHTML = htmlEscala();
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
