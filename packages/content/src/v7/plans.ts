/**
 * Plans (docs/adr/0001-plans.md) : les phrases du chat du plan, écrites à la lecture dans la langue de chacun (les
 * événements ne gardent que leurs variables : prénom, nom du minimoa). Jamais de genre, jamais la raison d'une attente.
 */
import { defineMessages } from '../i18n/core';

export const plansText = defineMessages({
  fr: {
    events: {
      seat_joined: (name: string): string => `${name} s’assoit à la table.`,
      seat_left: (name: string): string => `${name} quitte la table.`,
      confirmed: 'C’est confirmé : la tablée est au complet pour ce soir.',
      icebreaker: (minimoa: string): string => `${minimoa} : présentez-vous en une phrase, chacun son tour.`,
      day_of: (minimoa: string): string => `${minimoa} : c’est aujourd’hui. Pensez à vous dire à quoi vous ressemblez.`,
    },
    /** Prénom remplacé quand il ne peut pas être dit (place encore floue). */
    someone: 'Quelqu’un',
    /** Avantages de Minimoa+ montrés aux builds « Plans » (ADR §13 et C10). */
    perks: {
      plan_faces: 'Les visages des plans, nets avant la confirmation',
      other_cities: 'Les plans des quatre autres villes',
      plans_daily: 'Un plan posé par jour au lieu d’un par semaine',
      people_of_day: '3 personnes du jour au lieu d’une',
    },
    /** « Personnes bloquées » : un blocage fait depuis une tablée, sans prénom ni visage. */
    blocked: {
      ofPlan: (title: string, date: string): string => `Une personne du plan « ${title} » · ${date}`,
      ofPlanOn: (date: string): string => `Une personne d’un plan du ${date}`,
    },
    /** Réglages des notifications (builds « Plans ») : les deux interrupteurs des plans. */
    notify: {
      plans: 'Tes plans',
      planChat: 'Le chat de tes plans',
    },
    /** Les cinq questions de l'inscription (maquette §3.12) : la question, et pour chaque choix son libellé et sa ligne. */
    tastes: {
      envie: {
        text: 'Ce soir, tu as envie de quoi ?',
        choices: {
          verre: { label: 'Un verre qui s’éternise', hint: 'On refait le monde, on rentre tard.' },
          activite: { label: 'Un truc à faire', hint: 'Un jeu, une expo, une balade. On parle après.' },
        },
      },
      table: {
        text: 'À une table de six, tu fais quoi ?',
        choices: {
          lance: { label: 'Je lance les sujets', hint: 'Le silence, très peu pour moi.' },
          ecoute: { label: 'J’écoute d’abord', hint: 'Puis je place la bonne phrase.' },
        },
      },
      quartier: {
        text: 'Ton quartier, tu le connais comment ?',
        choices: {
          par_coeur: { label: 'Par cœur', hint: 'J’ai mes adresses, je les donne.' },
          arrive: { label: 'Je viens d’arriver', hint: 'Montrez-moi tout.' },
        },
      },
      curiosite: {
        text: 'Un inconnu te parle de sa passion pour les trains.',
        choices: {
          tout_savoir: { label: 'Je veux tout savoir', hint: 'Les horaires aussi.' },
          sortie: { label: 'Je cherche la sortie', hint: 'Poliment.' },
        },
      },
      fin: {
        text: 'Un bon plan, ça finit quand ?',
        choices: {
          tot: { label: 'Tôt, je me lève demain', hint: 'Et je l’assume.' },
          on_verra: { label: 'On verra bien', hint: 'Personne ne regarde l’heure.' },
        },
      },
    },
    /** « Ce que Nino sait de toi » : une puce par réponse (maquette §3.12, `fin`). */
    summary: {
      envie: { verre: 'Un verre qui s’éternise', activite: 'Un truc à faire' },
      table: { lance: 'Tu lances les sujets', ecoute: 'Tu écoutes d’abord' },
      quartier: { par_coeur: 'Tu connais ton quartier par cœur', arrive: 'Tu viens d’arriver dans le quartier' },
      curiosite: { tout_savoir: 'Tu veux tout savoir', sortie: 'Tu choisis tes sujets' },
      fin: { tot: 'Tu rentres tôt', on_verra: 'Tu ne regardes pas l’heure' },
    },
    /** Titre refusé : la vraie raison (maquette §9.10, 4), sans jamais répéter le titre. */
    titleRefused: {
      length: 'Un titre de 3 à 60 caractères.',
      emoji: 'Pas d’emoji dans le titre : les mots suffisent.',
      home: 'Un plan se passe dans un lieu public, jamais chez quelqu’un.',
      intoxication: 'Pas d’alcool à volonté ni de drogue dans le titre.',
      seduction: 'Un plan sert à se faire des amis, pas à draguer.',
      targeting: 'Tout le monde peut venir : le titre ne trie personne.',
      sale: 'Pas de vente ni de publicité dans un plan.',
      content: 'Ce titre ne passe pas. Garde l’absurde, enlève le reste.',
    },
    /** « Pourquoi Nino te le montre » (lot 1 : goûts, proximité, urgence ; une phrase née d'un fait). */
    why: {
      almost: 'Il manque une personne pour que ce plan se fasse.',
      near: 'C’est juste à côté de chez toi.',
      drink: 'Un verre qui s’éternise : c’est ce que tu aimes.',
      activity: 'Un truc à faire : c’est ce que tu aimes.',
      early: 'Ça commence tôt, tu rentreras tôt.',
    },
  },
  en: {
    events: {
      seat_joined: (name: string): string => `${name} takes a seat at the table.`,
      seat_left: (name: string): string => `${name} leaves the table.`,
      confirmed: 'It’s confirmed: the table is set for tonight.',
      icebreaker: (minimoa: string): string => `${minimoa}: introduce yourselves in one sentence, one at a time.`,
      day_of: (minimoa: string): string => `${minimoa}: it’s today. Remember to tell each other what you look like.`,
    },
    someone: 'Someone',
    perks: {
      plan_faces: 'Faces in plans, clear before confirmation',
      other_cities: 'Plans in the four other cities',
      plans_daily: 'One plan a day instead of one a week',
      people_of_day: '3 people of the day instead of one',
    },
    blocked: {
      ofPlan: (title: string, date: string): string => `Someone from the plan “${title}” · ${date}`,
      ofPlanOn: (date: string): string => `Someone from a plan on ${date}`,
    },
    notify: {
      plans: 'Your plans',
      planChat: 'Your plans’ chat',
    },
    tastes: {
      envie: {
        text: 'Tonight, what are you in the mood for?',
        choices: {
          verre: { label: 'A drink that lasts forever', hint: 'We fix the world and get home late.' },
          activite: { label: 'Something to do', hint: 'A game, an exhibition, a walk. We talk after.' },
        },
      },
      table: {
        text: 'At a table of six, what do you do?',
        choices: {
          lance: { label: 'I get the conversation going', hint: 'Silence isn’t my thing.' },
          ecoute: { label: 'I listen first', hint: 'Then I drop the right line.' },
        },
      },
      quartier: {
        text: 'How well do you know your neighbourhood?',
        choices: {
          par_coeur: { label: 'By heart', hint: 'I have my spots, and I share them.' },
          arrive: { label: 'I just moved here', hint: 'Show me everything.' },
        },
      },
      curiosite: {
        text: 'A stranger tells you about their passion for trains.',
        choices: {
          tout_savoir: { label: 'I want to know everything', hint: 'Timetables included.' },
          sortie: { label: 'I look for the exit', hint: 'Politely.' },
        },
      },
      fin: {
        text: 'When does a good plan end?',
        choices: {
          tot: { label: 'Early, I’m up tomorrow', hint: 'And I own it.' },
          on_verra: { label: 'We’ll see', hint: 'Nobody checks the time.' },
        },
      },
    },
    summary: {
      envie: { verre: 'A drink that lasts forever', activite: 'Something to do' },
      table: { lance: 'You get the conversation going', ecoute: 'You listen first' },
      quartier: { par_coeur: 'You know your neighbourhood by heart', arrive: 'You just moved to the neighbourhood' },
      curiosite: { tout_savoir: 'You want to know everything', sortie: 'You pick your topics' },
      fin: { tot: 'You head home early', on_verra: 'You don’t check the time' },
    },
    titleRefused: {
      length: 'A title of 3 to 60 characters.',
      emoji: 'No emoji in the title: words are enough.',
      home: 'A plan happens in a public place, never at someone’s home.',
      intoxication: 'No open bar or drugs in the title.',
      seduction: 'A plan is for making friends, not for flirting.',
      targeting: 'Anyone can come: the title doesn’t pick people.',
      sale: 'No selling or advertising in a plan.',
      content: 'This title doesn’t work. Keep the absurd, drop the rest.',
    },
    why: {
      almost: 'One more person and this plan happens.',
      near: 'It’s right next to where you live.',
      drink: 'A drink that lasts forever: that’s what you like.',
      activity: 'Something to do: that’s what you like.',
      early: 'It starts early, you’ll be home early.',
    },
  },
  es: {
    events: {
      seat_joined: (name: string): string => `${name} se sienta a la mesa.`,
      seat_left: (name: string): string => `${name} se levanta de la mesa.`,
      confirmed: '¡Confirmado! La mesa está completa para esta noche.',
      icebreaker: (minimoa: string): string => `${minimoa}: presentaos en una frase, por turnos.`,
      day_of: (minimoa: string): string => `${minimoa}: es hoy. Acordaos de deciros cómo sois para reconoceros.`,
    },
    someone: 'Alguien',
    perks: {
      plan_faces: 'Las caras de los planes, nítidas antes de la confirmación',
      other_cities: 'Los planes de las otras cuatro ciudades',
      plans_daily: 'Un plan publicado al día en lugar de uno a la semana',
      people_of_day: '3 personas del día en lugar de una',
    },
    blocked: {
      ofPlan: (title: string, date: string): string => `Una persona del plan «${title}» · ${date}`,
      ofPlanOn: (date: string): string => `Una persona de un plan del ${date}`,
    },
    notify: {
      plans: 'Tus planes',
      planChat: 'El chat de tus planes',
    },
    tastes: {
      envie: {
        text: 'Esta noche, ¿qué te apetece?',
        choices: {
          verre: { label: 'Una copa que se alarga', hint: 'Arreglamos el mundo y volvemos tarde.' },
          activite: { label: 'Algo que hacer', hint: 'Un juego, una expo, un paseo. Hablamos después.' },
        },
      },
      table: {
        text: 'En una mesa de seis, ¿qué haces?',
        choices: {
          lance: { label: 'Saco los temas', hint: 'El silencio no va conmigo.' },
          ecoute: { label: 'Primero escucho', hint: 'Luego suelto la frase justa.' },
        },
      },
      quartier: {
        text: '¿Cuánto conoces tu barrio?',
        choices: {
          par_coeur: { label: 'De memoria', hint: 'Tengo mis sitios y los comparto.' },
          arrive: { label: 'Acabo de llegar', hint: 'Enseñádmelo todo.' },
        },
      },
      curiosite: {
        text: 'Alguien a quien no conoces te habla de su pasión por los trenes.',
        choices: {
          tout_savoir: { label: 'Quiero saberlo todo', hint: 'Los horarios también.' },
          sortie: { label: 'Busco la salida', hint: 'Con educación.' },
        },
      },
      fin: {
        text: 'Un buen plan, ¿cuándo termina?',
        choices: {
          tot: { label: 'Pronto, mañana madrugo', hint: 'Y lo digo sin problema.' },
          on_verra: { label: 'Ya veremos', hint: 'Nadie mira la hora.' },
        },
      },
    },
    summary: {
      envie: { verre: 'Una copa que se alarga', activite: 'Algo que hacer' },
      table: { lance: 'Sacas los temas', ecoute: 'Primero escuchas' },
      quartier: { par_coeur: 'Conoces tu barrio de memoria', arrive: 'Acabas de llegar al barrio' },
      curiosite: { tout_savoir: 'Quieres saberlo todo', sortie: 'Eliges tus temas' },
      fin: { tot: 'Vuelves pronto', on_verra: 'No miras la hora' },
    },
    titleRefused: {
      length: 'Un título de 3 a 60 caracteres.',
      emoji: 'Sin emojis en el título: las palabras bastan.',
      home: 'Un plan se hace en un lugar público, nunca en casa de nadie.',
      intoxication: 'Nada de barra libre ni de drogas en el título.',
      seduction: 'Un plan sirve para hacer amigos, no para ligar.',
      targeting: 'Cualquiera puede venir: el título no deja fuera a nadie.',
      sale: 'Nada de ventas ni publicidad en un plan.',
      content: 'Este título no vale. Quédate con lo absurdo y quita el resto.',
    },
    why: {
      almost: 'Falta una persona para que este plan salga.',
      near: 'Está justo al lado de tu casa.',
      drink: 'Una copa que se alarga: es lo que te gusta.',
      activity: 'Algo que hacer: es lo que te gusta.',
      early: 'Empieza pronto, volverás pronto.',
    },
  },
  pt: {
    events: {
      seat_joined: (name: string): string => `${name} se senta à mesa.`,
      seat_left: (name: string): string => `${name} sai da mesa.`,
      confirmed: 'Está confirmado: a mesa está completa para hoje à noite.',
      icebreaker: (minimoa: string): string => `${minimoa}: se apresentem em uma frase, cada um na sua vez.`,
      day_of: (minimoa: string): string => `${minimoa}: é hoje. Lembrem de contar uns aos outros como vocês são, para se reconhecerem.`,
    },
    someone: 'Alguém',
    perks: {
      plan_faces: 'Os rostos dos planos, nítidos antes da confirmação',
      other_cities: 'Os planos das outras quatro cidades',
      plans_daily: 'Um plano publicado por dia em vez de um por semana',
      people_of_day: '3 pessoas do dia em vez de uma',
    },
    blocked: {
      ofPlan: (title: string, date: string): string => `Uma pessoa do plano “${title}” · ${date}`,
      ofPlanOn: (date: string): string => `Uma pessoa de um plano de ${date}`,
    },
    notify: {
      plans: 'Seus planos',
      planChat: 'O chat dos seus planos',
    },
    tastes: {
      envie: {
        text: 'Hoje à noite, você está a fim de quê?',
        choices: {
          verre: { label: 'Um drink que não acaba', hint: 'A gente conserta o mundo e volta tarde.' },
          activite: { label: 'Alguma coisa para fazer', hint: 'Um jogo, uma exposição, um passeio. A conversa vem depois.' },
        },
      },
      table: {
        text: 'Numa mesa de seis, o que você faz?',
        choices: {
          lance: { label: 'Eu puxo os assuntos', hint: 'Silêncio não é comigo.' },
          ecoute: { label: 'Primeiro eu escuto', hint: 'Depois solto a frase certa.' },
        },
      },
      quartier: {
        text: 'Quanto você conhece o seu bairro?',
        choices: {
          par_coeur: { label: 'De cor', hint: 'Tenho meus lugares e passo adiante.' },
          arrive: { label: 'Acabei de chegar', hint: 'Me mostrem tudo.' },
        },
      },
      curiosite: {
        text: 'Uma pessoa que você não conhece fala da paixão dela por trens.',
        choices: {
          tout_savoir: { label: 'Quero saber tudo', hint: 'Os horários também.' },
          sortie: { label: 'Procuro a saída', hint: 'Com educação.' },
        },
      },
      fin: {
        text: 'Um bom plano termina quando?',
        choices: {
          tot: { label: 'Cedo, amanhã eu acordo cedo', hint: 'E assumo.' },
          on_verra: { label: 'Vamos ver', hint: 'Ninguém olha a hora.' },
        },
      },
    },
    summary: {
      envie: { verre: 'Um drink que não acaba', activite: 'Alguma coisa para fazer' },
      table: { lance: 'Você puxa os assuntos', ecoute: 'Você escuta primeiro' },
      quartier: { par_coeur: 'Você conhece o seu bairro de cor', arrive: 'Você acabou de chegar no bairro' },
      curiosite: { tout_savoir: 'Você quer saber tudo', sortie: 'Você escolhe seus assuntos' },
      fin: { tot: 'Você volta cedo', on_verra: 'Você não olha a hora' },
    },
    titleRefused: {
      length: 'Um título de 3 a 60 caracteres.',
      emoji: 'Sem emoji no título: as palavras bastam.',
      home: 'Um plano acontece num lugar público, nunca na casa de alguém.',
      intoxication: 'Nada de open bar nem de drogas no título.',
      seduction: 'Um plano serve para fazer amigos, não para paquerar.',
      targeting: 'Qualquer pessoa pode vir: o título não escolhe ninguém.',
      sale: 'Nada de venda nem de publicidade num plano.',
      content: 'Esse título não passa. Fique com o absurdo, tire o resto.',
    },
    why: {
      almost: 'Falta uma pessoa para esse plano acontecer.',
      near: 'É bem pertinho da sua casa.',
      drink: 'Um drink que não acaba: é disso que você gosta.',
      activity: 'Alguma coisa para fazer: é disso que você gosta.',
      early: 'Começa cedo, você volta cedo.',
    },
  },
  nl: {
    events: {
      seat_joined: (name: string): string => `${name} schuift aan.`,
      seat_left: (name: string): string => `${name} verlaat de tafel.`,
      confirmed: 'Het is bevestigd: de tafel is compleet voor vanavond.',
      icebreaker: (minimoa: string): string => `${minimoa}: stel jezelf voor in één zin, om de beurt.`,
      day_of: (minimoa: string): string => `${minimoa}: het is vandaag. Vertel elkaar hoe je eruitziet.`,
    },
    someone: 'Iemand',
    perks: {
      plan_faces: 'Gezichten in plannen, scherp vóór de bevestiging',
      other_cities: 'De plannen in de vier andere steden',
      plans_daily: 'Eén plan per dag plaatsen in plaats van één per week',
      people_of_day: '3 mensen van de dag in plaats van één',
    },
    blocked: {
      ofPlan: (title: string, date: string): string => `Iemand van het plan ‘${title}’ · ${date}`,
      ofPlanOn: (date: string): string => `Iemand van een plan op ${date}`,
    },
    notify: {
      plans: 'Je plannen',
      planChat: 'De chat van je plannen',
    },
    tastes: {
      envie: {
        text: 'Waar heb je vanavond zin in?',
        choices: {
          verre: { label: 'Een drankje dat uitloopt', hint: 'We verbeteren de wereld en gaan laat naar huis.' },
          activite: { label: 'Iets om te doen', hint: 'Een spel, een expo, een wandeling. Daarna praten we.' },
        },
      },
      table: {
        text: 'Aan een tafel van zes, wat doe jij?',
        choices: {
          lance: { label: 'Ik begin over iets', hint: 'Stilte is niets voor mij.' },
          ecoute: { label: 'Ik luister eerst', hint: 'Dan zeg ik precies het goede.' },
        },
      },
      quartier: {
        text: 'Hoe goed ken je je buurt?',
        choices: {
          par_coeur: { label: 'Uit mijn hoofd', hint: 'Ik heb mijn adresjes en deel ze graag.' },
          arrive: { label: 'Ik woon hier net', hint: 'Laat me alles zien.' },
        },
      },
      curiosite: {
        text: 'Iemand die je niet kent vertelt over zijn passie voor treinen.',
        choices: {
          tout_savoir: { label: 'Ik wil alles weten', hint: 'De dienstregeling ook.' },
          sortie: { label: 'Ik zoek de uitgang', hint: 'Beleefd.' },
        },
      },
      fin: {
        text: 'Wanneer is een goed plan afgelopen?',
        choices: {
          tot: { label: 'Vroeg, ik moet morgen op', hint: 'En daar sta ik achter.' },
          on_verra: { label: 'We zien wel', hint: 'Niemand kijkt op de klok.' },
        },
      },
    },
    summary: {
      envie: { verre: 'Een drankje dat uitloopt', activite: 'Iets om te doen' },
      table: { lance: 'Jij begint over iets', ecoute: 'Jij luistert eerst' },
      quartier: { par_coeur: 'Je kent je buurt uit je hoofd', arrive: 'Je woont net in de buurt' },
      curiosite: { tout_savoir: 'Je wilt alles weten', sortie: 'Je kiest je onderwerpen' },
      fin: { tot: 'Je gaat vroeg naar huis', on_verra: 'Je kijkt niet op de klok' },
    },
    titleRefused: {
      length: 'Een titel van 3 tot 60 tekens.',
      emoji: 'Geen emoji in de titel: woorden zijn genoeg.',
      home: 'Een plan vindt plaats op een openbare plek, nooit bij iemand thuis.',
      intoxication: 'Geen onbeperkt drinken of drugs in de titel.',
      seduction: 'Een plan is om vrienden te maken, niet om te flirten.',
      targeting: 'Iedereen mag komen: de titel sluit niemand uit.',
      sale: 'Geen verkoop of reclame in een plan.',
      content: 'Deze titel kan niet. Houd het absurde, laat de rest weg.',
    },
    why: {
      almost: 'Nog één persoon en dit plan gaat door.',
      near: 'Het is vlak bij je huis.',
      drink: 'Een drankje dat uitloopt: daar hou je van.',
      activity: 'Iets om te doen: daar hou je van.',
      early: 'Het begint vroeg, je bent vroeg thuis.',
    },
  },
});
