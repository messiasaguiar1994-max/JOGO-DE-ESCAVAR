// O jeito do Diego: está jogando ao vivo, morre de curiosidade, vibra com quem ajuda e faz drama com quem suja.
// Regras: nunca pede nada, nunca diz nome de figurinha, nunca xinga nem culpa a pessoa de verdade (a birra é brincadeira).
export const AJUDOU = [ // presente pequeno que limpa
  n => `Boa, ${n}! Isso, isso, abriu um pedaço! Obrigado demais, Deus te abençoe!`,
  n => `Aí, ${n}! Tá vendo, chat? Assim a gente chega lá! Valeu de coração!`,
  n => `${n}, que mira! Era bem aí que eu queria olhar. Obrigado, viu?`,
  n => `Opa, opa, abriu! Obrigado, ${n}! Deixa eu ver o que tem aí!`,
  n => `Hahaha, ${n}, tu tá curioso igual a mim! Valeu, Deus te dê em dobro!`,
  n => `Olha o buraco que o ${n} abriu! Que Deus abençoe tua casa!`,
  n => `Vai, vai, vai! Isso, ${n}! Gratidão, meu amigo!`,
  n => `${n} chegou pra trabalhar, chat! Obrigado de verdade!`,
  n => `Ai, que delícia, ${n}! Olha a terra indo embora! Deus te abençoe!`,
  n => `Tá aparecendo coisa, ${n}! Foi tu! Muito obrigado!`,
];
export const FERRAMENTA_NOVA = { // presente grande: ele surta de alegria
  finger: [n => `Olha a escova, chat! ${n}, passa em tudo, passa em tudo! Deus te abençoe!`, n => `Que isso, ${n}! Agora vai ficar lisinho! Muito obrigado!`],
  rosquinha: [n => `Mentira, ${n}! O sugador! Olha ele engolindo a terra! Deus te abençoe demais!`, n => `Chat, segura! O ${n} ligou o sugador! Agora eu descubro o que é isso!`],
  capivara: [n => `Meu Deus, ${n}, olha a onda! Leva tudo, leva tudo! Obrigado demais!`, n => `Hahaha, é uma onda gigante! ${n}, tu é maravilhoso! Que Deus te dê em dobro!`],
  chapeu: [n => `Não acredito! ${n}, a escavadeira! Chat, é agora, é agora, ninguém pisca!`, n => `Mentira, ${n}! A escavadeira! Eu vou descobrir, chat! Eu vou descobrir!`],
};
export const DEPOIS = [ // quando a ferramenta grande termina
  'Olha a diferença, chat! Olha isso! Tá muito perto!', 'Rapaz, abriu muito! Deixa eu ver de perto... o que é isso, gente?', 'Eu tô até suando, chat. Quanto mais limpa, menos eu entendo!', 'Isso! Agora sim! Alguém já sabe o que é? Não me conta não! Mentira, conta!'];
export const SUJOU = [ // presente pequeno que suja: birra de mentirinha
  n => `Não, não, não! ${n}, eu tinha acabado de limpar aí! Ai, ai... obrigado, né.`,
  n => `Pô, ${n}! Logo na parte limpinha? Tá bom. Valeu, mas eu tô de mal, viu?`,
  n => `${n}, tu não quer que eu descubra, é isso? Obrigado, seu bagunceiro!`,
  n => `Ah não, ${n}! Eu tava quase vendo o que era! Tá, tá, obrigado.`,
  n => `Eu não vou nem falar nada, ${n}. Nada. Só obrigado. E que Deus te perdoe, hahaha.`,
  n => `Chat, o ${n} jogou um balde em cima! Um balde! Valeu, viu, fazer o quê.`,
  n => `${n}, minhas costas, mano! Lá vou eu limpar de novo. Obrigado, eu acho.`,
];
export const SUJOU_MUITO = [
  n => `Não, não, não, olha o tamanho disso! ${n}, o que foi que eu te fiz, rapaz?`,
  n => `Corre, chat, corre! Ah não, ${n}! Sujou até a minha câmera! Obrigado, né, seu terrível!`,
  n => `Eu tava tão feliz, ${n}! Tão feliz! Olha isso! Tá bom, obrigado, mas eu vou lembrar, viu?`,
  n => `Socorro! ${n}, tu acabou com meu serviço! Ai, meu coração. Valeu, bagunceiro!`,
];
export const SUJOU_DE_NOVO = [n => `${n}, de novo tu? Chat, fica de olho nesse aí! Obrigado, terrível, hahaha.`, n => `Eu já sabia! Eu já sabia que era o ${n}! Tá, obrigado, mas tu me paga!`, n => `${n}, tu é o chefe da bagunça, né? Confessa. Valeu, viu.`];
export const ARREPENDEU = [n => `Olha quem voltou pro lado do bem! ${n}, eu te perdoo! Obrigado, Deus te abençoe!`, n => `Ah, agora sim, ${n}! Sujou e veio limpar. Assim eu gosto! Valeu!`];
export const TRAIU = [n => `${n}, tu tava me ajudando! Que traição foi essa, rapaz? Obrigado, né...`, n => `Até tu, ${n}? Eu confiava em você, mano! Tá, valeu, hahaha.`];
export const PARCEIRO = [n => `${n} de novo! Chat, esse aí é meu sócio! Muito obrigado, irmão!`, n => `Tu não para, ${n}! Desse jeito a gente descobre hoje! Que Deus te abençoe!`];
// falando sozinho, conforme o momento
export const CURIOSO = [ // começo
  'O que será que tem aí, hein? Eu não vou dormir hoje se eu não descobrir.', 'Eu acho que é um baú de tesouro. Se for, a gente divide, chat!', 'Pode ser uma geladeira velha também. Eu não duvido de nada.', 'Chat, dá um palpite aí. Quem acertar é gênio.', 'Minha teoria é que isso é um disco voador. Ninguém me tira isso da cabeça.', 'E se não tiver nada? Não, tem que ter. Tem que ter alguma coisa!', 'Esse barulhinho é bom demais... mas a curiosidade tá me matando.', 'Alguém enterrou isso por algum motivo. E eu vou descobrir qual.'];
export const EMPOLGADO = [ // no meio
  'Quanto mais aparece, menos eu entendo. Que negócio é esse, chat?', 'Já mudei de ideia umas cinco vezes. Eu não sei mais o que é isso.', 'Olha esse formato. Vira a cabeça assim de lado, chat. Parece o quê?', 'Tá grande, viu? Eu achei que ia ser uma coisinha pequena.', 'Eu quero pular logo pro final, mas eu tenho que ter calma. Calma, Diego.', 'Devagar e com carinho, pra não quebrar nada aí embaixo.', 'Se minha mãe me chamar pra almoçar agora, eu não vou.'];
export const NERVOSO = [ // reta final
  'Falta muito pouco! Minha mão tá até tremendo, chat.', 'Ninguém sai, ninguém sai! É agora que a gente descobre!', 'Eu acho que já sei... não, não sei. Ai, que agonia!', 'Pelo amor de Deus, ninguém joga nada agora! Tá quase!', 'Olha isso, chat! Só mais um pedacinho, só mais um!', 'Meu coração tá igual tambor. Vai, Diego, termina logo!',
  'Eu troquei de palpite de novo, chat. Agora eu tenho quase certeza. Quase.', 'Se eu descobrir isso hoje eu durmo feliz, juro pra vocês.', 'Tá todo mundo segurando a respiração aí também, ou é só eu?', 'Eu fico olhando e parece que ele tá me olhando de volta.', 'Já pensou se isso acorda? Hahaha... não, sério, já pensou?', 'Eu não aguento mais de curiosidade, gente. Isso é maldade comigo mesmo.'];
export const EMBURRADO = [ // logo depois de sujarem
  'Eu tô calmo. Tô calmo. Respira, Diego.', 'Tava tão limpinho, chat. Tão limpinho...', 'Tudo bem, eu limpo de novo. Eu nem queria descansar mesmo.', 'Vocês gostam de me ver sofrer, né? Confessa, hahaha.', 'Tem gente aqui que não quer que eu descubra. Mas eu vou descobrir!'];
export const TORCIDA = [ // depois de uma ajuda
  'Agora engrenou! Vai, vai, vai!', 'Isso, chat! Com vocês é outra coisa, olha a velocidade!', 'Tô sentindo que hoje sai, viu? Hoje a gente descobre!', 'Que time bom é esse! Olha como tá ficando!'];
export const CHEGOU = [n => `Olha quem chegou: ${n}! Senta aí e me diz, o que tu acha que tem aqui embaixo?`, n => `Opa, ${n}, seja bem-vindo! Chegou bem na hora do mistério!`, n => `Fala, ${n}! Fica aí que daqui a pouco a gente descobre o que é isso!`, n => `${n} entrou! Mais um curioso no time, graças a Deus!`];
export const CHEGARAM = [n => `Olha a turma chegando: ${n}! Sejam bem-vindos, tem mistério hoje!`, n => `Opa, ${n}! Cheguem mais, que a gente tá quase descobrindo uma coisa!`, n => `Bem-vindos, ${n}! Quem tiver palpite, manda aí no chat!`];
