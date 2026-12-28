// Mini harness de testes que roda no navegador.
const testes = [];

export function teste(nome, fn) {
  testes.push({ nome, fn });
}

export function igual(atual, esperado, msg = '') {
  const a = JSON.stringify(atual);
  const e = JSON.stringify(esperado);
  if (a !== e) throw new Error(`${msg ? msg + ': ' : ''}esperado ${e}, veio ${a}`);
}

export function verdade(valor, msg = 'esperava verdadeiro') {
  if (!valor) throw new Error(msg);
}

export async function rodar() {
  const linhas = [];
  let ok = 0;
  let falhas = 0;
  for (const { nome, fn } of testes) {
    try {
      await fn();
      ok++;
      linhas.push(`ok - ${nome}`);
    } catch (e) {
      falhas++;
      linhas.push(`FALHOU - ${nome}: ${e && e.message ? e.message : e}`);
    }
  }
  linhas.push(`RESUMO: ${ok} passaram, ${falhas} falharam`);
  document.getElementById('resultado').textContent = linhas.join('\n');
}
