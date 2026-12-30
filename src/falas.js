// Tudo o que o Diego fala. Regras: nunca pede nada, nunca diz nome de figurinha, nunca xinga.
export const SOZINHO = [
  'Mano, esse barulhinho da água na terra é bom demais, eu ficava o dia inteiro aqui.',
  'Chat, qual o palpite de vocês? O que será que tá enterrado aí?',
  'Gente, isso aqui é grande, viu? Muito maior do que eu imaginava.',
  'Devagar e com carinho, pra não quebrar nada aí embaixo.',
  'Eu tô achando que isso tá enterrado há muito, muito tempo.',
  'Quem aí é do time da limpeza? E quem é do time da bagunça? Hahaha, eu tô de olho.',
  'Olha como a terra vai soltando... que satisfação, rapaz.',
  'Minha mãe não acredita que eu tô limpando alguma coisa por vontade própria, hahaha.',
  'Tem um monte de interrogação ali em cima que a gente ainda não descobriu. Uma de cada vez, chat.',
  'Será que é bicho? Será que é máquina? Eu já não sei mais de nada.',
  'Se alguém ficar quieto aqui, dá pra ouvir a terra caindo. Escuta só.',
  'Eu só paro quando isso aqui tiver brilhando, graças a Deus eu sou teimoso.',
  'Rapaz, imagina quem enterrou isso aí. Deu trabalho, viu?',
  'Chat, uma ajudinha de vocês nessa limpeza muda tudo, a gente descobre junto.',
];
export const PARTES = {
  costelas: { comeca: ['Opa, opa... tem uma coisa dura aqui. Chat, isso é osso?', 'Oxe, apareceu uma coisa aí! O que é aquilo?'], solta: ['Olha isso, são costelas! É um bicho, chat, e é um bicho enorme!', 'Gente, dá pra ver a costela inteirinha. Isso aqui já foi vivo!'] },
  ombro: { comeca: ['Pera, tem mais osso pra cá. Será que é um braço?', 'Oxe, isso aí é uma pata?'], solta: ['Olha o tamanho desse ombro! Que bicho tem um ombro desse, chat?', 'Isso é a parte da frente dele. Tá ficando bonito, viu?'] },
  traseira: { comeca: ['Tem coisa pra trás também. Será que é o rabo?', 'Gente, isso não acaba nunca, olha o comprimento!'], solta: ['É o quadril dele, chat! Então a cabeça tá pro outro lado.', 'Pronto, a parte de trás tá limpinha. Falta descobrir a cara dele.'] },
  chifre: { comeca: ['Pera aí... que ponta é essa saindo da terra?', 'Chat do céu, isso é um dente ou é um chifre?'], solta: ['É um chifre! Chat, esse bicho tem chifre!', 'Olha o tamanho desse chifre, rapaz. Agora eu fiquei com medo.'] },
  escudo: { comeca: ['Tem uma placa grandona aqui. Parece um escudo.', 'Que osso largo é esse? Nunca vi isso na vida.'], solta: ['Isso fica atrás da cabeça dele! Quem já sabe o que é, segura o segredo, hahaha.', 'Uma coroa de osso, mano! Que coisa linda.'] },
  face: { comeca: ['Chegou a hora, chat. Eu acho que isso aqui é a cara dele.', 'Ai meu Deus, tem um buraco de olho me olhando!'], solta: ['Olha a cara dele! Gente, tá quase, tá quase!', 'Apareceu o focinho! Falta muito pouco, chat!'] },
};
export const MARCOS = {
  25: ['Um quarto já foi, chat. E eu ainda não faço ideia do que é.', 'Vinte e cinco por cento! Tá aparecendo coisa, hein?'],
  50: ['Metade! Chat, metade já tá limpa. Agora vai!', 'Chegamos na metade. Quem apostou em pedra já perdeu, hahaha.'],
  75: ['Setenta e cinco por cento, mano! Tá quase inteiro.', 'Falta só um pedacinho. Ninguém sai daqui agora, eu tô nervoso.'],
  90: ['Pera... ele se mexeu? Chat, ele se mexeu! Vocês viram isso?', 'Gente, tremeu! Eu juro que tremeu agora!'],
};
export const LIMPOU = [
  n => `${n}, muito obrigado, mano! Olha a diferença que fez, Deus te abençoe!`,
  n => `Que isso, ${n}! Limpou bonito demais. Obrigado de coração!`,
  n => `Valeu, ${n}! Olha a terra indo embora, que Deus te dê em dobro.`,
  n => `${n} chegou trabalhando! Obrigado, viu? Gente boa demais.`,
  n => `Olha o ${n} ajudando! Obrigadão, Deus abençoe tua casa.`,
  n => `Aí sim, ${n}! Com você no time a gente descobre rapidinho.`,
  n => `${n}, tu é brabo! Olha como ficou limpinho. Gratidão!`,
  n => `Rapaz, ${n}, que ajuda boa! Que Deus te guarde sempre.`,
];
export const SUJOU = [
  n => `Pô, ${n}! Eu tinha acabado de limpar aí... Mas tá bom, obrigado, viu?`,
  n => `Não, ${n}, não faz isso comigo! Tá bom, eu limpo de novo. Valeu.`,
  n => `${n}, tu tá do lado de quem, rapaz? Obrigado, né... fazer o quê.`,
  n => `Ah não, ${n}! Logo na parte limpinha? Ai, ai. Obrigado mesmo assim.`,
  n => `Chat, vocês viram o que o ${n} fez? Eu agradeço, mas tô chateado, viu?`,
  n => `${n}, minhas costas, mano! Beleza, obrigado, lá vou eu de novo.`,
];
export const PESO = [n => `Faltam ${n} de terra, chat. É muita coisa, viu? Bora no foco.`, n => `Ainda tem ${n} em cima dele. Sozinho eu vou longe, com vocês é outra história.`, n => `Olha o contador: ${n}. Eu quero ver isso chegar no zero hoje!`];
// quando tem muita gente na fila, o agradecimento é curtinho pra ninguém ficar sem ouvir o nome
export const LIMPOU_CURTO = [n => `Valeu, ${n}! Deus te abençoe!`, n => `Obrigado, ${n}!`, n => `Boa, ${n}! Gratidão!`, n => `${n}, tu é brabo! Valeu!`, n => `Obrigadão, ${n}!`];
export const SUJOU_CURTO = [n => `Pô, ${n}! Valeu, né.`, n => `Ah não, ${n}! Tá bom, obrigado.`, n => `${n}, de novo não! Valeu.`];
export const TROCA = {
  rosquinha: n => `Que isso, ${n}! Chegou o sugador, chat! Olha ele puxando a terra. Deus te abençoe demais!`,
  capivara: n => `${n}, olha a onda que tu mandou! Leva tudo, leva tudo! Obrigado, viu?`,
  chapeu: n => `Mentira, ${n}! A escavadeira! Chat, é agora que a gente descobre!`,
};
export const TODOS = ['Achamos os seis, chat! Vocês são demais! E já tem mais coisa enterrada, bora de novo!', 'Coleção completa! Mano, que live! Vamos começar outra rodada, porque ainda tem mistério aí.'];
export const DESABOU = ['Chat, a gente tava tão longe... Respira, Diego. Vamos de novo.', 'Mano, voltou quase tudo! O time da limpeza vai deixar barato?'];
export const TEPTEP = ['Olha a pressão subindo! Isso, chat, no tep tep a água fica forte!', 'Boa, galera! Sentiram o jato ficar mais forte?'];
export const FERRAMENTA = { 2: 'Opa, ganhei um jato novo! Agora a coisa anda.', 3: 'Jato duplo, chat! Olha a força disso!', 4: 'Jato dourado! Mano, eu nem sabia que isso existia!' };
export const ACHOU = ['Meu Deus do céu... é um triceratops! Chat, a gente desenterrou um dinossauro inteiro!', 'Ele levantou, ele levantou! Olha o tamanho desse bicho, gente!', 'Olha cada osso, chat. Os três chifres, a coroa... Milhões de anos embaixo da terra, e foi a gente que achou!'];
export const COMENTARIOS = [
  ['Bia', 'é uma baleia', 'Baleia, Bia? No meio da terra? Hahaha, mas olha, pelo tamanho eu não duvido não.'],
  ['João', 'isso é um dragão', 'Dragão, João? Se for dragão eu largo a mangueira e saio correndo!'],
  ['Neide', 'boa noite Diego', 'Boa noite, Neide! Chegou na hora boa, senta aí e me ajuda a adivinhar.'],
  ['Caio', 'cuidado pra não quebrar', 'Tô indo no carinho, Caio. Se eu quebrar isso aqui eu nem durmo.'],
  ['Ana', 'que som gostoso', 'Né não, Ana? Isso aqui é melhor que terapia, hahaha.'],
];
