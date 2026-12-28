// Formulário de adicionar/editar um item.
import { SECOES, NIVEIS, statusDaSecao, regraNota, temAno, validarItem, novoId } from './regras.js';

// Monta o item a partir dos valores crus do formulário (função pura).
export function itemDoFormulario(valores, original, agoraIso) {
  const status = valores.status;
  const notaTexto = String(valores.nota ?? '');
  const anoTexto = String(valores.ano ?? '').trim();
  return {
    id: original ? original.id : novoId(),
    nome: String(valores.nome ?? '').trim(),
    secao: valores.secao,
    status,
    nota: regraNota(status) === 'nenhuma' || notaTexto === '' ? null : Number(notaTexto),
    ano: !temAno(status) || valores.naoLembro || anoTexto === '' ? null : Number(anoTexto),
    criadoEm: original ? original.criadoEm : agoraIso,
  };
}

const $ = (sel) => document.querySelector(sel);
const ROTULO_ANO = { terminei: 'Ano que terminou', larguei: 'Ano que larguei' };

function pilulas(nome, opcoes) {
  return opcoes.map(o =>
    `<label class="pilula${o.classe ? ' ' + o.classe : ''}"><input type="radio" name="${nome}" value="${o.valor}">`
    + `<span${o.classeTexto ? ` class="${o.classeTexto}"` : ''}>${o.texto}</span></label>`
  ).join('');
}

let ocupado = false; // um salvamento por vez

export function abrirFormulario({ item, secaoAtual, aoSalvar, aoExcluir }) {
  if (ocupado) return;
  const dialogo = $('#dialogo-item');
  const form = $('#form-item');
  const erro = form.querySelector('.erro');
  const salvar = $('#salvar-item');
  const excluir = $('#excluir-item');
  const naoLembro = $('#nao-lembro');
  const campoAno = $('#campo-ano');
  const anoAtual = String(new Date().getFullYear());
  let timerExcluir = null;

  const valorDe = (nome) => form.querySelector(`input[name="${nome}"]:checked`)?.value ?? '';
  const marcar = (nome, valor) => {
    const radio = form.querySelector(`input[name="${nome}"][value="${valor}"]`);
    if (radio) radio.checked = true;
  };
  const naoLembroAtivo = () => naoLembro.getAttribute('aria-pressed') === 'true';
  const definirNaoLembro = (ativo) => {
    naoLembro.setAttribute('aria-pressed', String(ativo));
    campoAno.disabled = ativo;
  };
  const mostrarErro = (texto) => {
    erro.textContent = texto;
    erro.hidden = false;
  };

  function desenharNotaEAno() {
    const status = valorDe('status');
    const regra = regraNota(status);
    const notaAtual = valorDe('nota');
    const opcoes = [1, 2, 3, 4, 5, 6, 7].map(n => ({ valor: String(n), texto: NIVEIS[n], classe: 'pilula-nota', classeTexto: `nota n${n}` }));
    if (regra === 'opcional') opcoes.push({ valor: '', texto: 'sem nota' });
    $('#op-nota').innerHTML = pilulas('nota', opcoes);
    if (notaAtual !== '' || regra === 'opcional') marcar('nota', notaAtual);
    $('#grupo-nota').hidden = regra === 'nenhuma';

    $('#grupo-ano').hidden = !temAno(status);
    $('#rotulo-ano').textContent = ROTULO_ANO[status] ?? 'Ano';
    if (temAno(status) && !campoAno.value && !naoLembroAtivo()) campoAno.value = anoAtual;
  }

  function desenharStatus() {
    const statusAtual = valorDe('status');
    $('#op-status').innerHTML = pilulas('status', statusDaSecao(valorDe('secao')).map(s => ({ valor: s.id, texto: s.rotulo })));
    marcar('status', statusAtual); // se não existe na nova seção, fica desmarcado
    desenharNotaEAno();
  }

  function voltarExcluir() {
    clearTimeout(timerExcluir);
    excluir.classList.remove('confirmar');
    excluir.textContent = 'Excluir';
  }

  // Enquanto grava, o diálogo não fecha e nenhum outro abre; se falhar, volta aberto com o que foi digitado.
  async function executar(botao, textoEsperando, acao) {
    const textoOriginal = botao.textContent;
    const botoes = [salvar, excluir, $('#cancelar-item')];
    ocupado = true;
    erro.hidden = true;
    botoes.forEach(b => { b.disabled = true; });
    botao.textContent = textoEsperando;
    try {
      await acao();
      ocupado = false;
      if (dialogo.open) dialogo.close();
    } catch (e) {
      ocupado = false;
      mostrarErro(e && e.message ? e.message : String(e));
      if (!dialogo.open) dialogo.showModal();
    } finally {
      ocupado = false;
      botoes.forEach(b => { b.disabled = false; });
      botao.textContent = textoOriginal;
      if (botao === excluir) voltarExcluir();
    }
  }

  // Preenche
  form.reset();
  erro.hidden = true;
  $('#titulo-item').textContent = item ? 'Editar' : 'Adicionar';
  $('#op-secao').innerHTML = pilulas('secao', SECOES.map(s => ({ valor: s.id, texto: s.nome })));
  marcar('secao', item ? item.secao : secaoAtual);
  $('#campo-nome').value = item ? item.nome : '';
  definirNaoLembro(Boolean(item) && temAno(item.status) && item.ano === null);
  campoAno.value = item && item.ano !== null ? String(item.ano) : '';
  desenharStatus();
  marcar('status', item ? item.status : 'terminei');
  desenharNotaEAno();
  if (item && item.nota) marcar('nota', String(item.nota));
  excluir.hidden = !item;
  voltarExcluir();

  // Eventos (atribuídos por propriedade pra não acumular a cada abertura)
  $('#op-secao').onchange = desenharStatus;
  $('#op-status').onchange = desenharNotaEAno;
  naoLembro.onclick = () => definirNaoLembro(!naoLembroAtivo());
  $('#cancelar-item').onclick = () => { if (!ocupado) dialogo.close(); };
  dialogo.oncancel = (e) => { if (ocupado) e.preventDefault(); };
  dialogo.onclose = voltarExcluir;

  excluir.onclick = () => {
    if (!excluir.classList.contains('confirmar')) {
      excluir.classList.add('confirmar');
      excluir.textContent = 'Confirmar exclusão';
      timerExcluir = setTimeout(voltarExcluir, 4000);
      return;
    }
    clearTimeout(timerExcluir);
    executar(excluir, 'Excluindo…', () => aoExcluir(item));
  };

  form.onsubmit = (e) => {
    e.preventDefault();
    const novo = itemDoFormulario({
      nome: $('#campo-nome').value,
      secao: valorDe('secao'),
      status: valorDe('status'),
      nota: valorDe('nota'),
      ano: campoAno.value,
      naoLembro: naoLembroAtivo(),
    }, item, new Date().toISOString());
    const erros = validarItem(novo);
    if (erros.length) {
      mostrarErro(erros[0]);
      return;
    }
    executar(salvar, 'Salvando…', () => aoSalvar(novo));
  };

  dialogo.showModal();
  if (!item) $('#campo-nome').focus();
}
