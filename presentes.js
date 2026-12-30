// Qual presente do TikTok faz o quê no jogo. Pelo nome; se for um que não está no cardápio, vale pelas moedas.
const NOMES = [
  ['rosa', /^(rose|rosa)$/i], ['gg', /^gg$/i], ['finger', /finger\s*heart|cora[çc][aã]o com os dedos/i], ['rosquinha', /donut|doughnut|rosquinha/i],
  ['capivara', /capybara|capivara/i], ['chapeu', /hat\s*(and|&|e)\s*mustache|chap[eé]u\s*e\s*bigode/i], ['tiktok', /^tik\s*tok$/i], ['dino', /(tiny|mini)\s*din[oy]/i],
];
export const NOMES_FALADOS = /(?<![\wÀ-ú])(rosas?|roses?|capivaras?|capybaras?|rosquinhas?|donuts?|tiny din[oy]|mini dino|finger heart|galaxy|universe)(?![\wÀ-ú])/g; // só minúsculo: "Rosa" pode ser o nome da pessoa
export function qualPresente(nome, moedas, qtd) {
  const n = String(nome || '').trim(), a = NOMES.find(([, re]) => re.test(n)); if (a) return { tipo: a[0], qtd };
  // fora do cardápio: sempre ajuda, no valor das moedas
  const m = Math.max(1, moedas || 1) * qtd;
  if ((moedas || 0) >= 99) return { tipo: 'chapeu', qtd: Math.min(6, qtd) };
  if (m >= 30) return { tipo: 'capivara', qtd: Math.round(m / 30) };
  if (m >= 5) return { tipo: 'finger', qtd: Math.round(m / 5) };
  return { tipo: 'rosa', qtd: m };
}
