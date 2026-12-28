import { teste, igual, verdade } from './mini.js';
import { itemDoFormulario } from '../js/formulario.js';
import { validarItem } from '../js/regras.js';

const agora = '2026-12-28T10:00:00Z';
const v = (o) => ({ nome: ' Frieren ', secao: 'animes', status: 'terminei', nota: '7', ano: '2026', naoLembro: false, ...o });

teste('novo item: id gerado, criadoEm agora, nome aparado, números', () => {
  const i = itemDoFormulario(v({}), null, agora);
  igual([i.nome, i.secao, i.status, i.nota, i.ano, i.criadoEm], ['Frieren', 'animes', 'terminei', 7, 2026, agora]);
  verdade(/^[a-z0-9]{8}$/.test(i.id));
  igual(validarItem(i), []);
});

teste('editar mantém id e criadoEm', () => {
  const orig = { id: 'abc12345', criadoEm: '2026-01-01T00:00:00Z' };
  const i = itemDoFormulario(v({}), orig, agora);
  igual([i.id, i.criadoEm], ['abc12345', '2026-01-01T00:00:00Z']);
});

teste('não lembro grava ano null', () => igual(itemDoFormulario(v({ naoLembro: true }), null, agora).ano, null));

teste('Terminei → Quero descarta nota e ano', () => {
  const i = itemDoFormulario(v({ status: 'quero' }), null, agora);
  igual([i.nota, i.ano], [null, null]);
  igual(validarItem(i), []);
});

teste('Vendo mantém nota opcional e descarta ano', () => {
  igual([itemDoFormulario(v({ status: 'vendo', nota: '6' }), null, agora).nota, itemDoFormulario(v({ status: 'vendo', nota: '' }), null, agora).nota], [6, null]);
  igual(itemDoFormulario(v({ status: 'vendo' }), null, agora).ano, null);
});

teste('Sem fim em Filmes é recusado pela validação', () => {
  verdade(validarItem(itemDoFormulario(v({ secao: 'filmes', status: 'semfim' }), null, agora)).length > 0);
});
