// Lê e grava dados.json no repositório pela API de conteúdo do GitHub.

export const CONFIG = { dono: 'M-Gimenes', repo: 'hobbies', branch: 'main', caminho: 'dados.json' };

const API = 'https://api.github.com';
const ERRO_CHAVE = 'Sua chave do GitHub não funcionou. Entre de novo com uma chave válida.';
const ERRO_REDE = 'Não consegui falar com o GitHub. Confira a internet e tente de novo.';
const ERRO_CONFLITO = 'Recarregue a página e tente de novo.';

export class ErroChave extends Error {
  constructor() {
    super(ERRO_CHAVE);
    this.name = 'ErroChave';
  }
}

export class ErroConflito extends Error {
  constructor() {
    super(ERRO_CONFLITO);
    this.name = 'ErroConflito';
  }
}

export function paraBase64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binario);
}

export function deBase64(b64) {
  const binario = atob(b64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(binario, c => c.charCodeAt(0)));
}

const cabecalhos = (token) => ({
  Authorization: `Bearer ${token}`,
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
});

const urlRepo = () => `${API}/repos/${CONFIG.dono}/${CONFIG.repo}`;
const urlConteudo = () => `${urlRepo()}/contents/${CONFIG.caminho}`;

// Faz a chamada e traduz falhas em mensagens pra pessoa.
async function chamar(fetchFn, url, opcoes) {
  let resposta;
  try {
    resposta = await fetchFn(url, opcoes);
  } catch (e) {
    throw new Error(ERRO_REDE);
  }
  if (resposta.status === 401 || resposta.status === 403) throw new ErroChave();
  return resposta;
}

export async function validarToken(token, fetchFn = fetch) {
  try {
    const resposta = await fetchFn(urlRepo(), { headers: cabecalhos(token), cache: 'no-store' });
    if (!resposta.ok) return false;
    const repo = await resposta.json();
    return repo.permissions?.push !== false;
  } catch (e) {
    return false;
  }
}

export async function lerDados(token, fetchFn = fetch) {
  const resposta = await chamar(fetchFn, `${urlConteudo()}?ref=${CONFIG.branch}`, { headers: cabecalhos(token), cache: 'no-store' });
  if (!resposta.ok) throw new Error(ERRO_REDE);
  const corpo = await resposta.json();
  return { dados: JSON.parse(deBase64(corpo.content)), sha: corpo.sha };
}

export async function gravarDados(token, dados, sha, mensagem, fetchFn = fetch) {
  const corpo = {
    message: mensagem,
    content: paraBase64(JSON.stringify(dados, null, 2) + '\n'),
    sha,
    branch: CONFIG.branch,
  };
  const resposta = await chamar(fetchFn, urlConteudo(), {
    method: 'PUT',
    headers: { ...cabecalhos(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo),
  });
  if (resposta.status === 409 || resposta.status === 422) throw new ErroConflito();
  if (!resposta.ok) throw new Error(ERRO_REDE);
  return (await resposta.json()).content.sha;
}

export async function salvarMudanca(token, mudanca, mensagem, fetchFn = fetch) {
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    const { dados, sha } = await lerDados(token, fetchFn);
    const novos = mudanca(dados);
    try {
      await gravarDados(token, novos, sha, mensagem, fetchFn);
      return novos;
    } catch (e) {
      if (!(e instanceof ErroConflito) || tentativa === 1) throw e;
    }
  }
}
