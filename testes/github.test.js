import { teste, igual } from './mini.js';
import { paraBase64, deBase64, salvarMudanca, validarToken, ErroChave } from '../js/github.js';

const resp = (status, corpo) => Promise.resolve(new Response(JSON.stringify(corpo), { status }));
function fakeGitHub(roteiro) { // roteiro: lista de respostas na ordem das chamadas
  const chamadas = [];
  const fn = (url, opt = {}) => {
    chamadas.push({ url, metodo: opt.method || 'GET', corpo: opt.body && JSON.parse(opt.body), opt });
    return roteiro.shift()();
  };
  return { fn, chamadas };
}
const conteudo = (dados) => paraBase64(JSON.stringify(dados));

teste('base64 UTF-8 ida e volta com acentos e macron', () => {
  const t = '{"nome":"Shōgun — Ação ★"}';
  igual(deBase64(paraBase64(t)), t);
  igual(deBase64(paraBase64(t).replace(/(.{10})/g, '$1\n')), t);
});

teste('salvarMudanca: lê, aplica e grava com sha e mensagem', async () => {
  const g = fakeGitHub([() => resp(200, { sha: 's1', content: conteudo({ itens: [] }) }), () => resp(200, { content: { sha: 's2' } })]);
  const r = await salvarMudanca('tk', d => ({ itens: [...d.itens, { id: 'n' }] }), 'Adiciona X (jogos)', g.fn);
  igual(r.itens.length, 1);
  igual(g.chamadas[0].url, 'https://api.github.com/repos/M-Gimenes/hobbies/contents/dados.json?ref=main');
  igual(g.chamadas[0].opt.headers.Authorization, 'Bearer tk');
  igual(g.chamadas[1].metodo, 'PUT');
  igual([g.chamadas[1].corpo.sha, g.chamadas[1].corpo.message, g.chamadas[1].corpo.branch], ['s1', 'Adiciona X (jogos)', 'main']);
  igual(JSON.parse(deBase64(g.chamadas[1].corpo.content)).itens.length, 1);
});

teste('salvarMudanca: conflito relê e tenta de novo uma vez', async () => {
  const g = fakeGitHub([
    () => resp(200, { sha: 's1', content: conteudo({ itens: [] }) }), () => resp(409, {}),
    () => resp(200, { sha: 's9', content: conteudo({ itens: [{ id: 'outro' }] }) }), () => resp(200, { content: { sha: 's10' } }),
  ]);
  const r = await salvarMudanca('tk', d => ({ itens: [...d.itens, { id: 'n' }] }), 'm', g.fn);
  igual(r.itens.map(i => i.id), ['outro', 'n']);
  igual(g.chamadas[3].corpo.sha, 's9');
});

teste('salvarMudanca: segundo conflito pede pra recarregar', async () => {
  const ler = () => resp(200, { sha: 's', content: conteudo({ itens: [] }) });
  const g = fakeGitHub([ler, () => resp(409, {}), ler, () => resp(422, {})]);
  let msg = '';
  try { await salvarMudanca('tk', d => d, 'm', g.fn); } catch (e) { msg = e.message; }
  igual(msg, 'Recarregue a página e tente de novo.');
});

teste('token inválido dá mensagem clara', async () => {
  const g = fakeGitHub([() => resp(401, { message: 'Bad credentials' })]);
  let msg = '';
  let ehErroChave = false;
  try { await salvarMudanca('ruim', d => d, 'm', g.fn); } catch (e) { msg = e.message; ehErroChave = e instanceof ErroChave; }
  igual(ehErroChave, true, 'é ErroChave');
  igual(msg, 'Sua chave do GitHub não funcionou. Entre de novo com uma chave válida.');
  igual(await validarToken('ruim', fakeGitHub([() => resp(401, {})]).fn), false);
  igual(await validarToken('bom', fakeGitHub([() => resp(200, { permissions: { push: true } })]).fn), true);
  igual(await validarToken('so-leitura', fakeGitHub([() => resp(200, { permissions: { push: false } })]).fn), false);
});

teste('sem internet dá mensagem de rede', async () => {
  const g = fakeGitHub([() => Promise.reject(new TypeError('Failed to fetch'))]);
  let msg = '';
  try { await salvarMudanca('tk', d => d, 'm', g.fn); } catch (e) { msg = e.message; }
  igual(msg, 'Não consegui falar com o GitHub. Confira a internet e tente de novo.');
  const g500 = fakeGitHub([() => resp(500, {})]);
  msg = '';
  try { await salvarMudanca('tk', d => d, 'm', g500.fn); } catch (e) { msg = e.message; }
  igual(msg, 'Não consegui falar com o GitHub. Confira a internet e tente de novo.');
});
