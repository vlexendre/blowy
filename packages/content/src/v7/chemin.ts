/**
 * Textes de Ton chemin (docs/CHEMIN.md) servis par l'API : carte, séance, révélation, types de minimoa, profil,
 * personne du jour, traits partagés. Les questions elles-mêmes sont des données (base, administration), pas ici.
 * `m` : nom du minimoa de la personne ; `name` : prénom de l'autre.
 */
import type { AxisSide, KnowsLevel, MinimoaType, VisionAxis } from '@blowy/domain';
import { defineMessages } from '../i18n/core';

type M = (m: string) => string;
type Revelations = Record<VisionAxis, Record<AxisSide, string>>;
type Types = Record<MinimoaType, { name: string; line: string }>;
type Empty = { title: string; text: M };

const fr = {
  map: {
    title: 'Ton chemin',
    today: {
      todo: ((m) => `${m} a 5 questions pour toi. 2 minutes.`) as M,
      done: ((m) => `Séance faite. ${m} revient demain avec 5 nouvelles questions.`) as M,
      bonus: 'Avec Minimoa+, l’étape suivante t’attend déjà.',
      all_done: 'Séance et bonus faits. À demain !',
    },
  },
  bonusHint: 'Invite un pote ou réponds à un bonjour : une séance bonus t’attend.',
  session: {
    intro: [
      (m) => `${m} a préparé 5 questions. C’est parti ?`,
      (m) => `Cinq questions, deux minutes. ${m} est tout ouïe.`,
    ] as M[],
    review: ((m) => `${m} révise avec toi : quelques questions déjà vues, pour voir si ça a bougé.`) as M,
    bonus: 'Séance bonus ! Merci d’avoir fait venir du monde.',
    quotaUsed: ((m) => `C’est tout pour aujourd’hui. ${m} revient demain avec la suite.`) as M,
    nothingLeft: 'Plus de nouvelles questions pour l’instant. Reviens bientôt, il y en aura d’autres.',
  },
  knows: {
    little: 'Il te connaît un peu',
    well: 'Il te connaît bien',
    very_well: 'Il te connaît très bien',
  } as Record<KnowsLevel, string>,
  revelation: {
    title: ((m) => `Ce que ${m} a appris`) as M,
    none: 'Merci pour tes réponses. Il range tout ça précieusement.',
    axes: {
      foyer: {
        high: 'Toi, tu construis un nid où tout le monde a sa place.',
        low: 'Toi, tu tiens à ta liberté comme à la prunelle de tes yeux.',
        mid: 'Toi, tu sais doser : les tiens, et un peu d’air.',
      },
      ancrage: {
        high: 'Toi, l’ailleurs t’appelle.',
        low: 'Toi, tes racines te portent.',
        mid: 'Toi, tu aimes ton coin, mais la porte reste entrouverte.',
      },
      elan: {
        high: 'Toi, tu as des projets plein les poches.',
        low: 'Toi, tu sais prendre ton temps, et c’est un talent.',
        mid: 'Toi, tu avances sans te presser.',
      },
      rythme: {
        high: 'Toi, tu te recharges au contact des autres.',
        low: 'Toi, le calme te remet d’aplomb.',
        mid: 'Toi, tu passes du canapé à la fête sans forcer.',
      },
      cap: {
        high: 'Toi, tu aimes savoir où tu vas.',
        low: 'Toi, tu laisses de la place à l’imprévu.',
        mid: 'Toi, un plan, oui, mais souple.',
      },
    } as Revelations,
  },
  types: {
    phare: { name: 'Le phare', line: 'Calme, fiable, un cap clair : on se repère grâce à toi.' },
    cocon: { name: 'Le cocon', line: 'Douillet et organisé : chez toi, tout le monde se sent bien.' },
    atelier: { name: 'L’atelier', line: 'Au calme et plein d’idées : tu fabriques tes projets à ta façon.' },
    hamac: { name: 'Le hamac', line: 'Tranquille et libre : tu sais savourer le moment.' },
    locomotive: { name: 'La locomotive', line: 'Dehors, organisé, ambitieux : tu embarques les autres.' },
    hote: { name: 'L’hôte', line: 'Tu aimes recevoir, et tout prévoir pour que la fête soit belle.' },
    comete: { name: 'La comète', line: 'Toujours en mouvement, toujours une nouvelle idée.' },
    fanfare: { name: 'La fanfare', line: 'Là où tu passes, ça s’anime, et sans plan.' },
  } as Types,
  typeHint: ((m) => `Encore quelques séances et ${m} te dira quel minimoa tu es.`) as M,
  profile: {
    title: ((m) => `Ce que ${m} sait de toi`) as M,
    detailTitle: 'Ton rapport détaillé',
    sure: (axis: string, pct: number) => `${axis} : sûr à ${pct} %.`,
    answers: (n: number) => (n <= 1 ? `${n} réponse dans Ton chemin.` : `${n} réponses dans Ton chemin.`),
  },
  person: {
    title: 'Ta personne du jour',
    together: 'Vous deux :',
    line: [
      // Le prénom est déjà écrit sur la carte, juste au-dessus : la phrase ne le redit pas.
      (m: string, _name: string) => `${m} a trouvé quelqu’un qui a répondu comme toi.`,
      (m: string, name: string) => `${name} n’habite pas loin. ${m} pense que vous allez bien vous entendre.`,
    ],
    openerFallback: 'Demande-lui ce qui a rendu sa journée meilleure.',
  },
  empty: {
    first_here: {
      title: 'Tu es parmi les premiers ici',
      text: (m) =>
        `${m} garde l’œil ouvert : dès que quelqu’un qui te ressemble arrive près de chez toi, il te le présente. Invite un pote pour accélérer les choses.`,
    },
    no_location: {
      title: 'Où est ton coin ?',
      text: (m) => `Choisis ta zone : sans elle, ${m} ne peut présenter personne près de chez toi.`,
    },
    not_ready: {
      title: 'Encore une ou deux séances',
      text: (m) => `${m} veut mieux te connaître avant de te présenter quelqu’un.`,
    },
  } as Record<'first_here' | 'no_location' | 'not_ready', Empty>,
  errors: {
    session: 'Cette séance n’existe pas.',
    answers: 'Réponds à chaque question de la séance, une fois chacune.',
  },
  tags: {
    calme: 'le goût du calme',
    monde: 'les soirées avec du monde',
    dehors: 'l’envie de sortir',
    cocooning: 'les soirées plaid',
    projets: 'des projets plein la tête',
    temps_libre: 'le temps pour soi',
    cuisine: 'la bonne cuisine',
    aventure: 'le goût de l’aventure',
    fete: 'la fête',
    sport: 'le sport',
    ordre: 'chaque chose à sa place',
    spontane: 'l’imprévu',
    plan: 'les plans bien ficelés',
    racines: 'l’attachement à son coin',
    voyage: 'l’envie d’ailleurs',
    famille: 'les grandes tablées',
    liberte: 'la liberté',
    fidelite: 'les amitiés solides',
    humour: 'l’humour',
    accueil: 'la porte toujours ouverte',
    curiosite: 'la curiosité',
    musique: 'la musique',
    nature: 'la nature',
    ville: 'la ville',
  } as Record<string, string>,
};

export const cheminText = defineMessages({
  fr,
  en: {
    map: {
      title: 'Your path',
      today: {
        todo: (m) => `${m} has 5 questions for you. 2 minutes.`,
        done: (m) => `Session done. ${m} will be back tomorrow with 5 new questions.`,
        bonus: 'With Minimoa+, the next step is already waiting.',
        all_done: 'Session and bonus done. See you tomorrow!',
      },
    },
    bonusHint: 'Invite a friend or answer a hello: a bonus session is waiting.',
    session: {
      intro: [
        (m) => `${m} has 5 questions ready. Shall we?`,
        (m) => `Five questions, two minutes. ${m} is all ears.`,
      ],
      review: (m) => `${m} is reviewing with you: a few questions you’ve seen, to see if anything changed.`,
      bonus: 'Bonus session! Thanks for bringing people in.',
      quotaUsed: (m) => `That’s it for today. ${m} will be back tomorrow with more.`,
      nothingLeft: 'No new questions for now. Come back soon, there’ll be more.',
    },
    knows: { little: 'Knows you a little', well: 'Knows you well', very_well: 'Knows you very well' },
    revelation: {
      title: (m) => `What ${m} learned`,
      none: 'Thanks for your answers. It’s keeping them safe.',
      axes: {
        foyer: {
          high: 'You build a nest where everyone has a place.',
          low: 'You treasure your freedom.',
          mid: 'You get the mix right: your people, and some air.',
        },
        ancrage: {
          high: 'Elsewhere is calling you.',
          low: 'Your roots carry you.',
          mid: 'You love your corner, but the door stays ajar.',
        },
        elan: {
          high: 'Your pockets are full of projects.',
          low: 'You know how to take your time, and that’s a talent.',
          mid: 'You move forward without rushing.',
        },
        rythme: {
          high: 'You recharge around other people.',
          low: 'Calm puts you back on your feet.',
          mid: 'You go from couch to party with ease.',
        },
        cap: {
          high: 'You like knowing where you’re going.',
          low: 'You leave room for the unexpected.',
          mid: 'A plan, yes, but a flexible one.',
        },
      },
    },
    types: {
      phare: {
        name: 'The lighthouse',
        line: 'Calm, reliable, a clear course: people find their way thanks to you.',
      },
      cocon: { name: 'The cocoon', line: 'Cozy and organized: everyone feels good at your place.' },
      atelier: { name: 'The workshop', line: 'Quiet and full of ideas: you build your projects your way.' },
      hamac: { name: 'The hammock', line: 'Easygoing and free: you know how to savor the moment.' },
      locomotive: {
        name: 'The locomotive',
        line: 'Out and about, organized, ambitious: you bring others along.',
      },
      hote: { name: 'The host', line: 'You love having people over, and planning so the party is perfect.' },
      comete: { name: 'The comet', line: 'Always on the move, always a new idea.' },
      fanfare: { name: 'The marching band', line: 'Wherever you go, things liven up, no plan needed.' },
    },
    typeHint: (m) => `A few more sessions and ${m} will tell you which minimoa you are.`,
    profile: {
      title: (m) => `What ${m} knows about you`,
      detailTitle: 'Your detailed report',
      sure: (axis: string, pct: number) => `${axis}: ${pct}% sure.`,
      answers: (n: number) => (n === 1 ? '1 answer in Your path.' : `${n} answers in Your path.`),
    },
    person: {
      title: 'Your person of the day',
      together: 'You two:',
      line: [
        (m: string, name: string) => `${m} found someone who answered like you: ${name}.`,
        (m: string, name: string) => `${name} lives nearby. ${m} thinks you’ll get along.`,
      ],
      openerFallback: 'Ask them what made their day better.',
    },
    empty: {
      first_here: {
        title: 'You’re one of the first here',
        text: (m) =>
          `${m} is keeping an eye out: as soon as someone like you shows up nearby, you’ll be introduced. Invite a friend to speed things up.`,
      },
      no_location: {
        title: 'Where’s your corner?',
        text: (m) => `Choose your area: without it, ${m} can’t introduce anyone near you.`,
      },
      not_ready: {
        title: 'One or two more sessions',
        text: (m) => `${m} wants to know you better before introducing someone.`,
      },
    },
    errors: {
      session: 'This session doesn’t exist.',
      answers: 'Answer each question of the session, once each.',
    },
    tags: {
      calme: 'a love of calm',
      monde: 'evenings with people',
      dehors: 'the urge to go out',
      cocooning: 'blanket evenings',
      projets: 'heads full of projects',
      temps_libre: 'time for yourself',
      cuisine: 'good food',
      aventure: 'a taste for adventure',
      fete: 'parties',
      sport: 'sports',
      ordre: 'everything in its place',
      spontane: 'the unexpected',
      plan: 'well-laid plans',
      racines: 'love for your corner',
      voyage: 'the call of elsewhere',
      famille: 'big tables',
      liberte: 'freedom',
      fidelite: 'solid friendships',
      humour: 'humor',
      accueil: 'an always open door',
      curiosite: 'curiosity',
      musique: 'music',
      nature: 'nature',
      ville: 'the city',
    },
  },
  es: {
    map: {
      title: 'Tu camino',
      today: {
        todo: (m) => `${m} tiene 5 preguntas para ti. 2 minutos.`,
        done: (m) => `Sesión hecha. ${m} vuelve mañana con 5 preguntas nuevas.`,
        bonus: 'Con Minimoa+, el siguiente paso ya te espera.',
        all_done: 'Sesión y extra hechas. ¡Hasta mañana!',
      },
    },
    bonusHint: 'Invita a un amigo o responde a un saludo: te espera una sesión extra.',
    session: {
      intro: [
        (m) => `${m} ha preparado 5 preguntas. ¿Empezamos?`,
        (m) => `Cinco preguntas, dos minutos. ${m} es todo oídos.`,
      ],
      review: (m) => `${m} repasa contigo: algunas preguntas ya vistas, para ver si algo ha cambiado.`,
      bonus: '¡Sesión extra! Gracias por traer gente.',
      quotaUsed: (m) => `Eso es todo por hoy. ${m} vuelve mañana con más.`,
      nothingLeft: 'No hay preguntas nuevas por ahora. Vuelve pronto, habrá más.',
    },
    knows: { little: 'Te conoce un poco', well: 'Te conoce bien', very_well: 'Te conoce muy bien' },
    revelation: {
      title: (m) => `Lo que ${m} ha aprendido`,
      none: 'Gracias por tus respuestas. Las guarda con cariño.',
      axes: {
        foyer: {
          high: 'Tú construyes un nido donde todos tienen su sitio.',
          low: 'Tú cuidas tu libertad como oro en paño.',
          mid: 'Tú sabes dosificar: los tuyos, y un poco de aire.',
        },
        ancrage: {
          high: 'A ti te llama otro lugar.',
          low: 'A ti tus raíces te sostienen.',
          mid: 'Tú quieres tu rincón, pero la puerta sigue entreabierta.',
        },
        elan: {
          high: 'Tú tienes los bolsillos llenos de proyectos.',
          low: 'Tú sabes tomarte tu tiempo, y es un talento.',
          mid: 'Tú avanzas sin prisa.',
        },
        rythme: {
          high: 'Tú recargas pilas con los demás.',
          low: 'A ti la calma te devuelve la energía.',
          mid: 'Tú pasas del sofá a la fiesta sin esfuerzo.',
        },
        cap: {
          high: 'A ti te gusta saber adónde vas.',
          low: 'Tú dejas sitio a lo imprevisto.',
          mid: 'Un plan, sí, pero flexible.',
        },
      },
    },
    types: {
      phare: {
        name: 'El faro',
        line: 'Tranquilidad, fiabilidad y un rumbo claro: contigo la gente se orienta.',
      },
      cocon: { name: 'El nido', line: 'Acogedor y organizado: en tu casa todo el mundo está a gusto.' },
      atelier: {
        name: 'El taller',
        line: 'Con calma y lleno de ideas: das forma a tus proyectos a tu manera.',
      },
      hamac: { name: 'La hamaca', line: 'Tranquilidad y libertad: sabes saborear el momento.' },
      locomotive: { name: 'La locomotora', line: 'Calle, organización, ambición: arrastras a los demás.' },
      hote: {
        name: 'El anfitrión',
        line: 'Te encanta recibir, y prepararlo todo para que la fiesta salga redonda.',
      },
      comete: { name: 'El cometa', line: 'Siempre en movimiento, siempre con una idea nueva.' },
      fanfare: { name: 'La charanga', line: 'Por donde pasas todo se anima, y sin plan.' },
    },
    typeHint: (m) => `Unas cuantas sesiones más y ${m} te dirá qué minimoa eres.`,
    profile: {
      title: (m) => `Lo que ${m} sabe de ti`,
      detailTitle: 'Tu informe detallado',
      sure: (axis: string, pct: number) => `${axis}: seguro al ${pct} %.`,
      answers: (n: number) => (n === 1 ? '1 respuesta en Tu camino.' : `${n} respuestas en Tu camino.`),
    },
    person: {
      title: 'Tu persona del día',
      together: 'Vosotros dos:',
      line: [
        (m: string, name: string) => `${m} ha encontrado a alguien que ha respondido como tú: ${name}.`,
        (m: string, name: string) => `${name} vive cerca. ${m} cree que os vais a llevar bien.`,
      ],
      openerFallback: 'Pregúntale qué le ha alegrado el día.',
    },
    empty: {
      first_here: {
        title: 'Estás entre los primeros aquí',
        text: (m) =>
          `${m} está atento: en cuanto alguien parecido a ti llegue cerca de tu casa, te lo presentará. Invita a un amigo para acelerar las cosas.`,
      },
      no_location: {
        title: '¿Dónde está tu rincón?',
        text: (m) => `Elige tu zona: sin ella, ${m} no puede presentarte a nadie cerca de ti.`,
      },
      not_ready: {
        title: 'Una o dos sesiones más',
        text: (m) => `${m} quiere conocerte mejor antes de presentarte a alguien.`,
      },
    },
    errors: {
      session: 'Esta sesión no existe.',
      answers: 'Responde a cada pregunta de la sesión, una vez cada una.',
    },
    tags: {
      calme: 'el gusto por la calma',
      monde: 'las noches con gente',
      dehors: 'las ganas de salir',
      cocooning: 'las noches de manta',
      projets: 'la cabeza llena de proyectos',
      temps_libre: 'el tiempo para uno mismo',
      cuisine: 'la buena cocina',
      aventure: 'el gusto por la aventura',
      fete: 'la fiesta',
      sport: 'el deporte',
      ordre: 'cada cosa en su sitio',
      spontane: 'lo imprevisto',
      plan: 'los planes bien atados',
      racines: 'el cariño por su rincón',
      voyage: 'las ganas de otros lugares',
      famille: 'las grandes mesas',
      liberte: 'la libertad',
      fidelite: 'las amistades sólidas',
      humour: 'el humor',
      accueil: 'la puerta siempre abierta',
      curiosite: 'la curiosidad',
      musique: 'la música',
      nature: 'la naturaleza',
      ville: 'la ciudad',
    },
  },
  pt: {
    map: {
      title: 'Seu caminho',
      today: {
        todo: (m) => `${m} tem 5 perguntas para você. 2 minutos.`,
        done: (m) => `Sessão feita. ${m} volta amanhã com 5 perguntas novas.`,
        bonus: 'Com o Minimoa+, a próxima etapa já está esperando.',
        all_done: 'Sessão e bônus feitos. Até amanhã!',
      },
    },
    bonusHint: 'Convide um amigo ou responda a um oi: uma sessão bônus está esperando você.',
    session: {
      intro: [
        (m) => `${m} preparou 5 perguntas. Vamos?`,
        (m) => `Cinco perguntas, dois minutos. ${m} é todo ouvidos.`,
      ],
      review: (m) => `${m} está revisando com você: algumas perguntas já vistas, para ver se algo mudou.`,
      bonus: 'Sessão bônus! Obrigado por trazer gente.',
      quotaUsed: (m) => `Por hoje é só. ${m} volta amanhã com mais.`,
      nothingLeft: 'Nenhuma pergunta nova por enquanto. Volte logo, vai ter mais.',
    },
    knows: {
      little: 'Ele te conhece um pouco',
      well: 'Ele te conhece bem',
      very_well: 'Ele te conhece muito bem',
    },
    revelation: {
      title: (m) => `O que ${m} aprendeu`,
      none: 'Obrigado pelas respostas. Ele guarda tudo com carinho.',
      axes: {
        foyer: {
          high: 'Você constrói um ninho onde todo mundo tem lugar.',
          low: 'Você cuida da sua liberdade como de um tesouro.',
          mid: 'Você sabe dosar: os seus, e um pouco de ar.',
        },
        ancrage: {
          high: 'Outros lugares estão chamando você.',
          low: 'Suas raízes te sustentam.',
          mid: 'Você ama o seu canto, mas a porta fica entreaberta.',
        },
        elan: {
          high: 'Você tem os bolsos cheios de projetos.',
          low: 'Você sabe ir com calma, e isso é um talento.',
          mid: 'Você avança sem pressa.',
        },
        rythme: {
          high: 'Você se recarrega perto das pessoas.',
          low: 'A calma te põe de pé de novo.',
          mid: 'Você vai do sofá à festa sem esforço.',
        },
        cap: {
          high: 'Você gosta de saber para onde vai.',
          low: 'Você deixa espaço para o imprevisto.',
          mid: 'Um plano, sim, mas flexível.',
        },
      },
    },
    types: {
      phare: { name: 'O farol', line: 'Calma, confiança, um rumo claro: as pessoas se orientam por você.' },
      cocon: { name: 'O casulo', line: 'Aconchegante e organizado: na sua casa todo mundo se sente bem.' },
      atelier: {
        name: 'O ateliê',
        line: 'Na calma e cheio de ideias: você cria seus projetos do seu jeito.',
      },
      hamac: { name: 'A rede', line: 'Tranquilidade e liberdade: você sabe saborear o momento.' },
      locomotive: { name: 'A locomotiva', line: 'Na rua, organizado, ambicioso: você leva os outros junto.' },
      hote: { name: 'O anfitrião', line: 'Você adora receber, e planejar tudo para a festa ser linda.' },
      comete: { name: 'O cometa', line: 'Sempre em movimento, sempre com uma ideia nova.' },
      fanfare: { name: 'A fanfarra', line: 'Por onde você passa, tudo se anima, sem plano.' },
    },
    typeHint: (m) => `Mais algumas sessões e ${m} vai dizer que minimoa você é.`,
    profile: {
      title: (m) => `O que ${m} sabe sobre você`,
      detailTitle: 'Seu relatório detalhado',
      sure: (axis: string, pct: number) => `${axis}: ${pct}% de certeza.`,
      answers: (n: number) => (n === 1 ? '1 resposta no Seu caminho.' : `${n} respostas no Seu caminho.`),
    },
    person: {
      title: 'Sua pessoa do dia',
      together: 'Vocês dois:',
      line: [
        (m: string, name: string) => `${m} encontrou alguém que respondeu como você: ${name}.`,
        (m: string, name: string) => `${name} mora perto. ${m} acha que vocês vão se dar bem.`,
      ],
      openerFallback: 'Pergunte o que deixou o dia dessa pessoa melhor.',
    },
    empty: {
      first_here: {
        title: 'Você está entre os primeiros aqui',
        text: (m) =>
          `${m} está de olho: assim que alguém parecido com você chegar perto da sua casa, ele vai te apresentar. Convide um amigo para acelerar.`,
      },
      no_location: {
        title: 'Onde fica o seu canto?',
        text: (m) => `Escolha sua região: sem ela, ${m} não pode apresentar ninguém perto de você.`,
      },
      not_ready: {
        title: 'Mais uma ou duas sessões',
        text: (m) => `${m} quer te conhecer melhor antes de apresentar alguém.`,
      },
    },
    errors: {
      session: 'Esta sessão não existe.',
      answers: 'Responda a cada pergunta da sessão, uma vez cada.',
    },
    tags: {
      calme: 'o gosto pela calma',
      monde: 'as noites com gente',
      dehors: 'a vontade de sair',
      cocooning: 'as noites de manta',
      projets: 'a cabeça cheia de projetos',
      temps_libre: 'o tempo para si',
      cuisine: 'a boa comida',
      aventure: 'o gosto pela aventura',
      fete: 'a festa',
      sport: 'o esporte',
      ordre: 'cada coisa no seu lugar',
      spontane: 'o imprevisto',
      plan: 'os planos bem amarrados',
      racines: 'o carinho pelo seu canto',
      voyage: 'a vontade de outros lugares',
      famille: 'as mesas cheias',
      liberte: 'a liberdade',
      fidelite: 'as amizades sólidas',
      humour: 'o humor',
      accueil: 'a porta sempre aberta',
      curiosite: 'a curiosidade',
      musique: 'a música',
      nature: 'a natureza',
      ville: 'a cidade',
    },
  },
  nl: {
    map: {
      title: 'Jouw pad',
      today: {
        todo: (m) => `${m} heeft 5 vragen voor je. 2 minuten.`,
        done: (m) => `Sessie gedaan. ${m} komt morgen terug met 5 nieuwe vragen.`,
        bonus: 'Met Minimoa+ wacht de volgende stap al op je.',
        all_done: 'Sessie en bonus gedaan. Tot morgen!',
      },
    },
    bonusHint: 'Nodig een vriend uit of beantwoord een hallo: er wacht een bonussessie.',
    session: {
      intro: [
        (m) => `${m} heeft 5 vragen klaar. Zullen we?`,
        (m) => `Vijf vragen, twee minuten. ${m} is één en al oor.`,
      ],
      review: (m) =>
        `${m} herhaalt met je: een paar vragen die je al zag, om te zien of er iets veranderd is.`,
      bonus: 'Bonussessie! Bedankt dat je mensen meebrengt.',
      quotaUsed: (m) => `Dat was het voor vandaag. ${m} komt morgen terug met meer.`,
      nothingLeft: 'Even geen nieuwe vragen. Kom snel terug, er komen er meer.',
    },
    knows: { little: 'Kent je een beetje', well: 'Kent je goed', very_well: 'Kent je heel goed' },
    revelation: {
      title: (m) => `Wat ${m} heeft geleerd`,
      none: 'Bedankt voor je antwoorden. Hij bewaart ze goed.',
      axes: {
        foyer: {
          high: 'Jij bouwt een nest waar iedereen een plek heeft.',
          low: 'Jij koestert je vrijheid.',
          mid: 'Jij vindt de juiste mix: je mensen, en wat lucht.',
        },
        ancrage: {
          high: 'Jij hoort het verre roepen.',
          low: 'Jouw wortels dragen je.',
          mid: 'Jij houdt van je plekje, maar de deur staat op een kier.',
        },
        elan: {
          high: 'Jij zit vol plannen.',
          low: 'Jij neemt je tijd, en dat is een talent.',
          mid: 'Jij gaat vooruit zonder te haasten.',
        },
        rythme: {
          high: 'Jij laadt op tussen de mensen.',
          low: 'Rust zet jou weer op de been.',
          mid: 'Jij gaat moeiteloos van bank naar feest.',
        },
        cap: {
          high: 'Jij weet graag waar je heen gaat.',
          low: 'Jij laat ruimte voor het onverwachte.',
          mid: 'Een plan, ja, maar een soepel plan.',
        },
      },
    },
    types: {
      phare: {
        name: 'De vuurtoren',
        line: 'Rustig, betrouwbaar, een duidelijke koers: anderen vinden hun weg dankzij jou.',
      },
      cocon: { name: 'De cocon', line: 'Knus en georganiseerd: bij jou voelt iedereen zich thuis.' },
      atelier: { name: 'De werkplaats', line: 'Rustig en vol ideeën: je bouwt je projecten op jouw manier.' },
      hamac: { name: 'De hangmat', line: 'Relaxed en vrij: jij weet te genieten van het moment.' },
      locomotive: { name: 'De locomotief', line: 'Op pad, georganiseerd, ambitieus: jij neemt anderen mee.' },
      hote: {
        name: 'De gastheer',
        line: 'Je ontvangt graag mensen, en plant alles zodat het feest geslaagd is.',
      },
      comete: { name: 'De komeet', line: 'Altijd in beweging, altijd een nieuw idee.' },
      fanfare: { name: 'De fanfare', line: 'Waar jij komt, wordt het levendig, zonder plan.' },
    },
    typeHint: (m) => `Nog een paar sessies en ${m} vertelt je welke minimoa je bent.`,
    profile: {
      title: (m) => `Wat ${m} over je weet`,
      detailTitle: 'Je uitgebreide rapport',
      sure: (axis: string, pct: number) => `${axis}: ${pct}% zeker.`,
      answers: (n: number) => (n === 1 ? '1 antwoord in Jouw pad.' : `${n} antwoorden in Jouw pad.`),
    },
    person: {
      title: 'Jouw persoon van de dag',
      together: 'Jullie twee:',
      line: [
        (m: string, name: string) => `${m} vond iemand die net als jij antwoordde: ${name}.`,
        (m: string, name: string) => `${name} woont dichtbij. ${m} denkt dat het klikt.`,
      ],
      openerFallback: 'Vraag wat de dag van die persoon beter maakte.',
    },
    empty: {
      first_here: {
        title: 'Je bent een van de eersten hier',
        text: (m) =>
          `${m} houdt een oogje in het zeil: zodra er iemand zoals jij in de buurt komt, stelt hij jullie voor. Nodig een vriend uit om het te versnellen.`,
      },
      no_location: {
        title: 'Waar is jouw plek?',
        text: (m) => `Kies je gebied: zonder kan ${m} niemand bij jou in de buurt voorstellen.`,
      },
      not_ready: {
        title: 'Nog een of twee sessies',
        text: (m) => `${m} wil je beter leren kennen voordat hij iemand voorstelt.`,
      },
    },
    errors: {
      session: 'Deze sessie bestaat niet.',
      answers: 'Beantwoord elke vraag van de sessie, één keer.',
    },
    tags: {
      calme: 'liefde voor rust',
      monde: 'avonden met mensen',
      dehors: 'zin om erop uit te gaan',
      cocooning: 'dekentjesavonden',
      projets: 'een hoofd vol plannen',
      temps_libre: 'tijd voor jezelf',
      cuisine: 'lekker eten',
      aventure: 'zin in avontuur',
      fete: 'feestjes',
      sport: 'sport',
      ordre: 'alles op zijn plek',
      spontane: 'het onverwachte',
      plan: 'goed doordachte plannen',
      racines: 'gehechtheid aan je plek',
      voyage: 'het verlangen naar elders',
      famille: 'lange tafels',
      liberte: 'vrijheid',
      fidelite: 'stevige vriendschappen',
      humour: 'humor',
      accueil: 'een deur die altijd openstaat',
      curiosite: 'nieuwsgierigheid',
      musique: 'muziek',
      nature: 'de natuur',
      ville: 'de stad',
    },
  },
});
