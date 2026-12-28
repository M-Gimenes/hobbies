import { teste, igual } from './mini.js';

// Lê as cores de style.css e confere contraste WCAG AA (4,5:1) de todo texto pequeno.
const css = await (await fetch('../style.css?t=' + Date.now())).text();

function tokens(seletor) {
  const inicio = css.indexOf(seletor);
  const corpo = css.slice(css.indexOf('{', inicio) + 1, css.indexOf('}', inicio));
  return Object.fromEntries([...corpo.matchAll(/--([\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
}

const claro = tokens(':root, :root[data-theme="light"]');
const escuro = { ...claro, ...tokens(':root[data-theme="dark"]') };

function cor(tema, nome) {
  let valor = tema[nome];
  while (valor.startsWith('var(')) valor = tema[valor.slice(6, -1)];
  return valor;
}

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a, b) {
  const [l1, l2] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

// [texto, fundo]
const PARES = [
  ['ink', 'bg'], ['muted', 'bg'], ['accent', 'bg'], ['on-accent', 'accent'], ['t1', 'bg'],
  ...[1, 2, 3, 4, 5, 6].map(n => [`t${n}`, `t${n}-bg`]),
];

const reprovados = (tema) => PARES
  .map(([texto, fundo]) => [texto, fundo, contraste(cor(tema, texto), cor(tema, fundo))])
  .filter(([, , razao]) => razao < 4.5)
  .map(([texto, fundo, razao]) => `--${texto} em --${fundo}: ${razao.toFixed(2)}`);

teste('contraste AA no tema claro', () => igual(reprovados(claro), []));
teste('contraste AA no tema escuro', () => igual(reprovados(escuro), []));

teste('contraste AA das cores de cada seção, nos dois temas', () => {
  const falhas = [];
  for (const secao of ['filmes', 'series', 'jogos', 'animes']) {
    for (const [nomeTema, tema, seletor] of [
      ['claro', claro, `body[data-secao="${secao}"] {`],
      ['escuro', escuro, `:root[data-theme="dark"] body[data-secao="${secao}"] {`],
    ]) {
      if (!css.includes(seletor)) { falhas.push(`${secao}/${nomeTema}: sem cor definida`); continue; }
      const t = { ...tema, ...tokens(seletor.slice(0, -2)) };
      for (const [texto, fundo] of [['accent', 'bg'], ['on-accent', 'accent'], ['t6', 't6-bg']]) {
        const razao = contraste(cor(t, texto), cor(t, fundo));
        if (razao < 4.5) falhas.push(`${secao}/${nomeTema}: --${texto} em --${fundo} ${razao.toFixed(2)}`);
      }
    }
  }
  igual(falhas, []);
});
