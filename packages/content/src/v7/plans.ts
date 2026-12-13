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
      plan_faces: 'Les visages des places confirmées, nets avant d’avoir ta place',
      other_cities: 'Les plans des autres villes ouvertes',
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
        text: 'Ce que tu veux de ta vie, en ce moment ?',
        choices: {
          verre: { label: 'Du temps pour les gens', hint: 'Des soirées longues, des liens qui durent.' },
          activite: { label: 'Des projets à mener', hint: 'Avancer, construire, voir le chemin parcouru.' },
        },
      },
      table: {
        text: 'Une grande décision arrive. Tu fais comment ?',
        choices: {
          lance: { label: 'Je fonce', hint: 'Je verrai bien en route.' },
          ecoute: { label: 'Je prends le temps', hint: 'J’écoute, je pèse, puis je choisis.' },
        },
      },
      quartier: {
        text: 'Dans cinq ans, tu te vois où ?',
        choices: {
          par_coeur: { label: 'Ici, avec mes repères', hint: 'Mon quartier, mes gens, mes adresses.' },
          arrive: { label: 'Ailleurs, peut-être', hint: 'Une autre ville, un autre pays : je garde la porte ouverte.' },
        },
      },
      curiosite: {
        text: 'Une vie réussie, c’est plutôt…',
        choices: {
          tout_savoir: { label: 'Tout essayer', hint: 'Plusieurs métiers, plusieurs vies.' },
          sortie: { label: 'Bien choisir', hint: 'Peu de choses, mais à fond.' },
        },
      },
      fin: {
        text: 'Ton avenir, tu le prépares comment ?',
        choices: {
          tot: { label: 'Je prévois', hint: 'Un cap, des étapes, et je m’y tiens.' },
          on_verra: { label: 'Au jour le jour', hint: 'Le reste suivra.' },
        },
      },
    },
    /** « Ce que Nino sait de toi » : une puce par réponse (maquette §3.12, `fin`). */
    summary: {
      envie: { verre: 'Du temps pour les gens', activite: 'Des projets à mener' },
      table: { lance: 'Tu fonces', ecoute: 'Tu prends le temps de choisir' },
      quartier: { par_coeur: 'Tu te vois ici dans cinq ans', arrive: 'Tu te vois peut-être ailleurs' },
      curiosite: { tout_savoir: 'Tu veux tout essayer', sortie: 'Tu choisis peu, mais à fond' },
      fin: { tot: 'Tu prépares ton avenir', on_verra: 'Tu vis au jour le jour' },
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
      answers: (agreed: number, answered: number): string => `À cette table, on a répondu comme toi à ${agreed} questions sur ${answered} aujourd’hui.`,
      answersHost: (agreed: number, answered: number): string => `Qui pose ce plan a répondu comme toi à ${agreed} questions sur ${answered} aujourd’hui.`,
      careDaily: (n: number): string => (n === 1 ? 'Une personne de cette table passe voir son minimoa tous les jours. Comme toi.' : `${n} personnes de cette table passent voir leur minimoa tous les jours. Comme toi.`),
      careAhead: (n: number): string => (n === 1 ? 'Une personne de cette table s’occupe de son minimoa avant qu’il ait faim. Comme toi.' : `${n} personnes de cette table s’occupent de leur minimoa avant qu’il ait faim. Comme toi.`),
      hostKnows: 'Qui pose ce plan connaît toutes les adresses. Toi, tu viens d’arriver. Ça devrait coller.',
      hostNew: 'Qui pose ce plan vient d’arriver. Toi, tu connais toutes les adresses. Ça devrait coller.',
      tableListens: 'À cette table, on écoute plutôt. Toi, tu lances les sujets.',
      tableTalks: 'Quelqu’un à cette table lance les sujets. Toi, tu écoutes d’abord.',
    },
    /** Histoire de la tablée (tablée confirmée) : une phrase par fait partagé ; `names` déjà joints (« Léa et Tom »). */
    story: {
      and: 'et',
      complement: (name: string, other: 'par_coeur' | 'arrive'): string => (other === 'par_coeur' ? `${name} connaît toutes les adresses. Toi, tu viens d’arriver.` : `${name} vient d’arriver. Toi, tu connais toutes les adresses.`),
      answer: (names: string, tag: string, today: boolean): string => (today ? `${names} et toi, aujourd’hui : ${tag}.` : `${names} et toi, ces derniers jours : ${tag}.`),
      /** Soin commun : `you` vrai quand je suis du nombre (« Malo et toi, vous… »). */
      care: (names: string, you: boolean, value: string): string => {
        const who = you ? `${names} et toi, vous` : names;
        const s = you ? { passe: 'passez', soccupe: 'vous occupez', prefere: 'préférez', votre: 'votre', vôtre: 'du vôtre' } : { passe: 'passent', soccupe: 's’occupent', prefere: 'préfèrent', votre: 'leur', vôtre: 'du leur' };
        switch (value) {
          case 'quotidien': return `${who} ${s.passe} voir ${s.votre} minimoa tous les jours. Du monde fiable, a priori.`;
          case 'devance': return `${who} ${s.soccupe} de ${s.votre} minimoa avant qu’il ait faim. Des gens prévoyants.`;
          case 'matin': return `${who} ${s.soccupe} ${s.vôtre} le matin. Personne ne sera pressé ce soir.`;
          case 'journee': return `${who} ${s.soccupe} ${s.vôtre} en journée. Des gens organisés.`;
          case 'soir': return `${who} ${s.soccupe} ${s.vôtre} le soir. Personne ne sera pressé.`;
          case 'nourrir': return `${who} ${s.prefere} le nourrir. Il y aura de quoi grignoter.`;
          case 'jouer': return `${who} ${s.prefere} jouer avec. Ça promet.`;
          case 'sieste': return `${who} ${s.prefere} la sieste. Une soirée tranquille, alors.`;
          default: return `${who} ${s.prefere} les câlins. Une tablée douce.`;
        }
      },
    },
    /** Histoire pour la carte partagée : les mêmes faits, sans aucun prénom (`n` : personnes de la tablée concernées). */
    storyShared: {
      complement: 'À cette table, quelqu’un connaît toutes les adresses et quelqu’un vient d’arriver.',
      answer: (n: number, tag: string, today: boolean): string => (today ? `${n} personnes de cette table ont répondu pareil aujourd’hui : ${tag}.` : `${n} personnes de cette table ont répondu pareil ces derniers jours : ${tag}.`),
      care: (n: number, value: string): string => {
        switch (value) {
          case 'quotidien': return `${n} personnes de cette table passent voir leur minimoa tous les jours. Du monde fiable, a priori.`;
          case 'devance': return `${n} personnes de cette table s’occupent de leur minimoa avant qu’il ait faim. Des gens prévoyants.`;
          case 'matin': return `${n} personnes de cette table s’occupent du leur le matin. Personne ne sera pressé ce soir.`;
          case 'journee': return `${n} personnes de cette table s’occupent du leur en journée. Des gens organisés.`;
          case 'soir': return `${n} personnes de cette table s’occupent du leur le soir. Personne ne sera pressé.`;
          case 'nourrir': return `${n} personnes de cette table préfèrent nourrir le leur. Il y aura de quoi grignoter.`;
          case 'jouer': return `${n} personnes de cette table préfèrent jouer avec le leur. Ça promet.`;
          case 'sieste': return `${n} personnes de cette table préfèrent la sieste. Une soirée tranquille, alors.`;
          default: return `${n} personnes de cette table préfèrent les câlins. Une tablée douce.`;
        }
      },
    },
    /** Moi › « Ce que Nino sait de toi » (`GET /v1/me/known`) : à toi seul, tout ce qui sert. */
    /** Fin de séance (lot 2) : part réelle d'une réponse dans la ville (la question n'a pas de point final). */
    todayIn: (city: string, pct: number, question: string): string => `Aujourd’hui à ${city}, ${pct} % ont répondu comme toi à « ${question} »`,
    /** Souvenir d'un plan (`n` : places confirmées). */
    souvenir: (n: number, minimoa: string): string => `${n} ${n <= 1 ? 'inconnu' : 'inconnus'}, 0 silence gênant (d’après ${minimoa}).`,
    /** Licence ODbL : sous toute liste de lieux qui en vient. */
    osmAttribution: '© les contributeurs d’OpenStreetMap',
    placeRefused: {
      home: 'Un plan se passe dans un lieu public, jamais chez quelqu’un. Propose un bar, un café, un parc…',
      content: 'Ce lieu ne passe pas. Donne juste son nom et sa rue.',
      far: 'Ce lieu est trop loin de ta ville.',
      postcode: 'Ajoute le code postal du lieu.',
      limit: 'Tu as déjà proposé trois lieux aujourd’hui. Merci ! Reviens demain.',
    },
    /** D8 · Aperçu public : titre neutre d'un plan dont le titre n'est pas encore relu par l'équipe. */
    previewTitle: {
      bar: 'Un plan dans un bar',
      bistrot: 'Un plan dans un bistrot',
      cafe: 'Un plan dans un café',
      restaurant: 'Un plan au restaurant',
      cafe_jeux: 'Un plan dans un café-jeux',
      cinema: 'Un plan au cinéma',
      musee: 'Un plan au musée',
      marche: 'Un plan au marché',
      parc: 'Un plan au parc',
      place: 'Un plan sur une place',
      balade: 'Une balade',
    },
    known: {
      intro: 'Nino s’en sert pour te présenter des gens qui veulent la même vie. Il ne répète jamais tes réponses : il dit seulement ce que vous avez en commun.',
      seances: (n: number): string => (n === 0 ? 'Pas encore de séance ces 30 derniers jours.' : n === 1 ? '1 séance ces 30 derniers jours.' : `${n} séances ces 30 derniers jours.`),
      notYet: 'Nino ne sait pas encore comment tu t’occupes de lui : il faut une semaine de soins.',
      care: {
        quotidien: 'Tu passes le voir tous les jours.',
        a_son_heure: 'Tu passes le voir à ton rythme.',
        nourrir: 'Tu le nourris surtout.',
        jouer: 'Tu joues surtout avec lui.',
        sieste: 'Tu lui fais surtout faire la sieste.',
        calin: 'Tu lui fais surtout des câlins.',
        un_peu_de_tout: 'Tu fais un peu de tout avec lui.',
        matin: 'Plutôt le matin.',
        journee: 'Plutôt en journée.',
        soir: 'Plutôt le soir.',
        devance: 'Tu t’en occupes avant qu’il ait faim.',
        repond: 'Tu réponds quand il a besoin de toi.',
      },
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
      plan_faces: 'Faces of confirmed seats, clear before you have your seat',
      other_cities: 'Plans in the other open cities',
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
        text: 'What do you want from life right now?',
        choices: {
          verre: { label: 'Time for people', hint: 'Long evenings, friendships that last.' },
          activite: { label: 'Projects to build', hint: 'Moving forward, making things, seeing how far you’ve come.' },
        },
      },
      table: {
        text: 'A big decision is coming. How do you handle it?',
        choices: {
          lance: { label: 'I go for it', hint: 'I’ll figure it out on the way.' },
          ecoute: { label: 'I take my time', hint: 'I listen, I weigh it up, then I choose.' },
        },
      },
      quartier: {
        text: 'Five years from now, where do you see yourself?',
        choices: {
          par_coeur: { label: 'Here, close to my roots', hint: 'My neighborhood, my people, my places.' },
          arrive: { label: 'Somewhere else, maybe', hint: 'Another city, another country: I keep the door open.' },
        },
      },
      curiosite: {
        text: 'A good life is more about…',
        choices: {
          tout_savoir: { label: 'Trying everything', hint: 'Several jobs, several lives.' },
          sortie: { label: 'Choosing well', hint: 'A few things, all in.' },
        },
      },
      fin: {
        text: 'How do you plan for the future?',
        choices: {
          tot: { label: 'I plan ahead', hint: 'A direction, some steps, and I stick to them.' },
          on_verra: { label: 'One day at a time', hint: 'The rest will follow.' },
        },
      },
    },
    summary: {
      envie: { verre: 'Time for people', activite: 'Projects to build' },
      table: { lance: 'You go for it', ecoute: 'You take your time to choose' },
      quartier: { par_coeur: 'You see yourself here in five years', arrive: 'You may see yourself elsewhere' },
      curiosite: { tout_savoir: 'You want to try everything', sortie: 'You choose a few things, all in' },
      fin: { tot: 'You plan ahead', on_verra: 'You live one day at a time' },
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
      answers: (agreed: number, answered: number): string => `At this table, people answered like you on ${agreed} of ${answered} questions today.`,
      answersHost: (agreed: number, answered: number): string => `Whoever posted this plan answered like you on ${agreed} of ${answered} questions today.`,
      careDaily: (n: number): string => (n === 1 ? 'Someone at this table checks on their minimoa every day. Like you.' : `${n} people at this table check on their minimoa every day. Like you.`),
      careAhead: (n: number): string => (n === 1 ? 'Someone at this table looks after their minimoa before it gets hungry. Like you.' : `${n} people at this table look after their minimoa before it gets hungry. Like you.`),
      hostKnows: 'Whoever posted this plan knows all the spots. You just moved here. Should be a good fit.',
      hostNew: 'Whoever posted this plan just moved here. You know all the spots. Should be a good fit.',
      tableListens: 'This table is more on the listening side. You get the conversation going.',
      tableTalks: 'Someone at this table gets the conversation going. You listen first.',
    },
    story: {
      and: 'and',
      complement: (name: string, other: 'par_coeur' | 'arrive'): string => (other === 'par_coeur' ? `${name} knows all the spots. You just moved here.` : `${name} just moved here. You know all the spots.`),
      answer: (names: string, tag: string, today: boolean): string => (today ? `${names} and you, today: ${tag}.` : `${names} and you, these past days: ${tag}.`),
      care: (names: string, you: boolean, value: string): string => {
        const who = you ? `${names} and you` : names;
        const their = you ? 'your' : 'their';
        switch (value) {
          case 'quotidien': return `${who} check on ${their} minimoa every day. Reliable people, it seems.`;
          case 'devance': return `${who} look after ${their} minimoa before it gets hungry. Thoughtful people.`;
          case 'matin': return `${who} look after ${their}s in the morning. Nobody will be in a rush tonight.`;
          case 'journee': return `${who} look after ${their}s during the day. Organised people.`;
          case 'soir': return `${who} look after ${their}s in the evening. Nobody will be in a rush.`;
          case 'nourrir': return `${who} mostly feed ${their}s. There will be snacks.`;
          case 'jouer': return `${who} mostly play with ${their}s. Promising.`;
          case 'sieste': return `${who} mostly put ${their}s down for naps. A quiet evening, then.`;
          default: return `${who} mostly give ${their}s cuddles. A gentle table.`;
        }
      },
    },
    /** Fin de séance (lot 2) : part réelle d'une réponse dans la ville (la question n'a pas de point final). */
    todayIn: (city: string, pct: number, question: string): string => `Today in ${city}, ${pct}% answered like you to “${question}”`,
    /** Souvenir d'un plan (`n` : places confirmées). */
    souvenir: (n: number, minimoa: string): string => `${n} ${n === 1 ? 'stranger' : 'strangers'}, 0 awkward silences (according to ${minimoa}).`,
    /** Licence ODbL : sous toute liste de lieux qui en vient. */
    osmAttribution: '© OpenStreetMap contributors',
    placeRefused: {
      home: 'A plan happens in a public place, never at someone’s home. Suggest a bar, a café, a park…',
      content: 'This place doesn’t work. Just give its name and street.',
      far: 'This place is too far from your city.',
      postcode: 'Add the place’s postcode.',
      limit: 'You’ve already suggested three places today. Thank you! Come back tomorrow.',
    },
    storyShared: {
      complement: 'At this table, someone knows every spot and someone just moved here.',
      answer: (n: number, tag: string, today: boolean): string => (today ? `${n} people at this table answered the same today: ${tag}.` : `${n} people at this table answered the same these past days: ${tag}.`),
      care: (n: number, value: string): string => {
        switch (value) {
          case 'quotidien': return `${n} people at this table check on their minimoa every day. Reliable people, it seems.`;
          case 'devance': return `${n} people at this table look after their minimoa before it gets hungry. Thoughtful people.`;
          case 'matin': return `${n} people at this table look after theirs in the morning. Nobody will be in a rush tonight.`;
          case 'journee': return `${n} people at this table look after theirs during the day. Organised people.`;
          case 'soir': return `${n} people at this table look after theirs in the evening. Nobody will be in a rush.`;
          case 'nourrir': return `${n} people at this table mostly feed theirs. There will be snacks.`;
          case 'jouer': return `${n} people at this table mostly play with theirs. Promising.`;
          case 'sieste': return `${n} people at this table mostly put theirs down for naps. A quiet evening, then.`;
          default: return `${n} people at this table mostly give theirs cuddles. A gentle table.`;
        }
      },
    },
    /** D8 · Aperçu public : titre neutre d'un plan dont le titre n'est pas encore relu par l'équipe. */
    previewTitle: {
      bar: 'A plan at a bar',
      bistrot: 'A plan at a bistro',
      cafe: 'A plan at a café',
      restaurant: 'A plan at a restaurant',
      cafe_jeux: 'A plan at a board-game café',
      cinema: 'A plan at the cinema',
      musee: 'A plan at a museum',
      marche: 'A plan at the market',
      parc: 'A plan in the park',
      place: 'A plan on a square',
      balade: 'A walk',
    },
    known: {
      intro: 'Nino uses this to introduce you to people who want the same life. He never repeats your answers: he only says what you have in common.',
      seances: (n: number): string => (n === 0 ? 'No session in the last 30 days yet.' : n === 1 ? '1 session in the last 30 days.' : `${n} sessions in the last 30 days.`),
      notYet: 'Nino doesn’t know yet how you look after him: it takes a week of care.',
      care: {
        quotidien: 'You check on him every day.',
        a_son_heure: 'You check on him at your own pace.',
        nourrir: 'You mostly feed him.',
        jouer: 'You mostly play with him.',
        sieste: 'You mostly put him down for naps.',
        calin: 'You mostly give him cuddles.',
        un_peu_de_tout: 'You do a bit of everything with him.',
        matin: 'Mostly in the morning.',
        journee: 'Mostly during the day.',
        soir: 'Mostly in the evening.',
        devance: 'You look after him before he gets hungry.',
        repond: 'You respond when he needs you.',
      },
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
      plan_faces: 'Las caras de los sitios confirmados, nítidas antes de tener tu sitio',
      other_cities: 'Los planes de las demás ciudades abiertas',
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
        text: '¿Qué quieres de la vida ahora mismo?',
        choices: {
          verre: { label: 'Tiempo para la gente', hint: 'Noches largas, amistades que duran.' },
          activite: { label: 'Proyectos que sacar adelante', hint: 'Avanzar, construir, ver el camino recorrido.' },
        },
      },
      table: {
        text: 'Llega una gran decisión. ¿Cómo lo haces?',
        choices: {
          lance: { label: 'Me lanzo', hint: 'Ya veré por el camino.' },
          ecoute: { label: 'Me tomo mi tiempo', hint: 'Escucho, peso y luego elijo.' },
        },
      },
      quartier: {
        text: 'Dentro de cinco años, ¿dónde te ves?',
        choices: {
          par_coeur: { label: 'Aquí, con mis raíces', hint: 'Mi barrio, mi gente, mis sitios.' },
          arrive: { label: 'En otro lugar, quizá', hint: 'Otra ciudad, otro país: dejo la puerta abierta.' },
        },
      },
      curiosite: {
        text: 'Una vida lograda es más bien…',
        choices: {
          tout_savoir: { label: 'Probarlo todo', hint: 'Varios oficios, varias vidas.' },
          sortie: { label: 'Elegir bien', hint: 'Pocas cosas, pero a fondo.' },
        },
      },
      fin: {
        text: 'Tu futuro, ¿cómo lo preparas?',
        choices: {
          tot: { label: 'Lo planeo', hint: 'Un rumbo, unos pasos, y los cumplo.' },
          on_verra: { label: 'Día a día', hint: 'Lo demás ya llegará.' },
        },
      },
    },
    summary: {
      envie: { verre: 'Tiempo para la gente', activite: 'Proyectos que sacar adelante' },
      table: { lance: 'Te lanzas', ecoute: 'Te tomas tu tiempo para elegir' },
      quartier: { par_coeur: 'Te ves aquí dentro de cinco años', arrive: 'Quizá te ves en otro lugar' },
      curiosite: { tout_savoir: 'Quieres probarlo todo', sortie: 'Eliges pocas cosas, pero a fondo' },
      fin: { tot: 'Preparas tu futuro', on_verra: 'Vives día a día' },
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
      answers: (agreed: number, answered: number): string => `En esta mesa, hoy han respondido como tú a ${agreed} de ${answered} preguntas.`,
      answersHost: (agreed: number, answered: number): string => `Quien publica este plan ha respondido hoy como tú a ${agreed} de ${answered} preguntas.`,
      careDaily: (n: number): string => (n === 1 ? 'Una persona de esta mesa pasa a ver a su minimoa todos los días. Como tú.' : `${n} personas de esta mesa pasan a ver a su minimoa todos los días. Como tú.`),
      careAhead: (n: number): string => (n === 1 ? 'Una persona de esta mesa cuida de su minimoa antes de que tenga hambre. Como tú.' : `${n} personas de esta mesa cuidan de su minimoa antes de que tenga hambre. Como tú.`),
      hostKnows: 'Quien publica este plan conoce todos los sitios. Tú acabas de llegar. Debería encajar.',
      hostNew: 'Quien publica este plan acaba de llegar. Tú conoces todos los sitios. Debería encajar.',
      tableListens: 'En esta mesa se escucha más bien. Tú sacas los temas.',
      tableTalks: 'Alguien en esta mesa saca los temas. Tú primero escuchas.',
    },
    story: {
      and: 'y',
      complement: (name: string, other: 'par_coeur' | 'arrive'): string => (other === 'par_coeur' ? `${name} conoce todos los sitios. Tú acabas de llegar.` : `${name} acaba de llegar. Tú conoces todos los sitios.`),
      answer: (names: string, tag: string, today: boolean): string => (today ? `${names} y tú, hoy: ${tag}.` : `${names} y tú, estos días: ${tag}.`),
      care: (names: string, you: boolean, value: string): string => {
        const who = you ? `${names} y tú` : names;
        const v = you
          ? { pasa: 'pasáis', cuida: 'cuidáis', prefiere: 'preferís', su: 'vuestro' }
          : { pasa: 'pasan', cuida: 'cuidan', prefiere: 'prefieren', su: 'su' };
        switch (value) {
          case 'quotidien': return `${who} ${v.pasa} a ver a ${v.su} minimoa todos los días. Gente fiable, en principio.`;
          case 'devance': return `${who} ${v.cuida} de ${v.su} minimoa antes de que tenga hambre. Gente previsora.`;
          case 'matin': return `${who} ${v.cuida} de ${v.su} minimoa por la mañana. Nadie irá con prisa esta noche.`;
          case 'journee': return `${who} ${v.cuida} de ${v.su} minimoa durante el día. Gente organizada.`;
          case 'soir': return `${who} ${v.cuida} de ${v.su} minimoa por la noche. Nadie irá con prisa.`;
          case 'nourrir': return `${who} ${v.prefiere} darle de comer. Habrá algo para picar.`;
          case 'jouer': return `${who} ${v.prefiere} jugar con él. Promete.`;
          case 'sieste': return `${who} ${v.prefiere} la siesta. Una noche tranquila, entonces.`;
          default: return `${who} ${v.prefiere} los mimos. Una mesa tierna.`;
        }
      },
    },
    /** Fin de séance (lot 2) : part réelle d'une réponse dans la ville (la question n'a pas de point final). */
    todayIn: (city: string, pct: number, question: string): string => `Hoy en ${city}, el ${pct} % respondió como tú a «${question}»`,
    /** Souvenir d'un plan (`n` : places confirmées). */
    souvenir: (n: number, minimoa: string): string => `${n} ${n === 1 ? 'desconocido' : 'desconocidos'}, 0 silencios incómodos (según ${minimoa}).`,
    /** Licence ODbL : sous toute liste de lieux qui en vient. */
    osmAttribution: '© colaboradores de OpenStreetMap',
    placeRefused: {
      home: 'Un plan se hace en un lugar público, nunca en casa de nadie. Propón un bar, un café, un parque…',
      content: 'Este lugar no vale. Indica solo su nombre y su calle.',
      far: 'Este lugar está demasiado lejos de tu ciudad.',
      postcode: 'Añade el código postal del lugar.',
      limit: 'Ya has propuesto tres lugares hoy. ¡Gracias! Vuelve mañana.',
    },
    storyShared: {
      complement: 'En esta mesa, alguien conoce todos los sitios y alguien acaba de llegar.',
      answer: (n: number, tag: string, today: boolean): string => (today ? `${n} personas de esta mesa respondieron lo mismo hoy: ${tag}.` : `${n} personas de esta mesa respondieron lo mismo estos días: ${tag}.`),
      care: (n: number, value: string): string => {
        switch (value) {
          case 'quotidien': return `${n} personas de esta mesa pasan a ver a su minimoa todos los días. Gente fiable, en principio.`;
          case 'devance': return `${n} personas de esta mesa cuidan de su minimoa antes de que tenga hambre. Gente previsora.`;
          case 'matin': return `${n} personas de esta mesa cuidan de su minimoa por la mañana. Nadie irá con prisa esta noche.`;
          case 'journee': return `${n} personas de esta mesa cuidan de su minimoa durante el día. Gente organizada.`;
          case 'soir': return `${n} personas de esta mesa cuidan de su minimoa por la noche. Nadie irá con prisa.`;
          case 'nourrir': return `${n} personas de esta mesa prefieren darle de comer. Habrá algo para picar.`;
          case 'jouer': return `${n} personas de esta mesa prefieren jugar con él. Promete.`;
          case 'sieste': return `${n} personas de esta mesa prefieren la siesta. Una noche tranquila, entonces.`;
          default: return `${n} personas de esta mesa prefieren los mimos. Una mesa tierna.`;
        }
      },
    },
    /** D8 · Aperçu public : titre neutre d'un plan dont le titre n'est pas encore relu par l'équipe. */
    previewTitle: {
      bar: 'Un plan en un bar',
      bistrot: 'Un plan en un bistró',
      cafe: 'Un plan en un café',
      restaurant: 'Un plan en un restaurante',
      cafe_jeux: 'Un plan en un café de juegos',
      cinema: 'Un plan en el cine',
      musee: 'Un plan en un museo',
      marche: 'Un plan en el mercado',
      parc: 'Un plan en el parque',
      place: 'Un plan en una plaza',
      balade: 'Un paseo',
    },
    known: {
      intro: 'Nino lo usa para presentarte a gente que quiere la misma vida. Nunca repite tus respuestas: solo dice lo que tenéis en común.',
      seances: (n: number): string => (n === 0 ? 'Aún ninguna sesión en los últimos 30 días.' : n === 1 ? '1 sesión en los últimos 30 días.' : `${n} sesiones en los últimos 30 días.`),
      notYet: 'Nino aún no sabe cómo lo cuidas: hace falta una semana de cuidados.',
      care: {
        quotidien: 'Pasas a verlo todos los días.',
        a_son_heure: 'Pasas a verlo a tu ritmo.',
        nourrir: 'Sobre todo le das de comer.',
        jouer: 'Sobre todo juegas con él.',
        sieste: 'Sobre todo lo pones a dormir la siesta.',
        calin: 'Sobre todo le das mimos.',
        un_peu_de_tout: 'Haces un poco de todo con él.',
        matin: 'Más bien por la mañana.',
        journee: 'Más bien durante el día.',
        soir: 'Más bien por la noche.',
        devance: 'Lo cuidas antes de que tenga hambre.',
        repond: 'Respondes cuando te necesita.',
      },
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
      plan_faces: 'Os rostos dos lugares confirmados, nítidos antes de você ter seu lugar',
      other_cities: 'Os planos das outras cidades abertas',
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
        text: 'O que você quer da vida agora?',
        choices: {
          verre: { label: 'Tempo para as pessoas', hint: 'Noites longas, amizades que duram.' },
          activite: { label: 'Projetos para tocar', hint: 'Avançar, construir, ver o caminho percorrido.' },
        },
      },
      table: {
        text: 'Vem aí uma grande decisão. Como você faz?',
        choices: {
          lance: { label: 'Eu vou', hint: 'Descubro no caminho.' },
          ecoute: { label: 'Eu levo meu tempo', hint: 'Escuto, peso, depois escolho.' },
        },
      },
      quartier: {
        text: 'Daqui a cinco anos, onde você se vê?',
        choices: {
          par_coeur: { label: 'Aqui, com minhas raízes', hint: 'Meu bairro, minha gente, meus lugares.' },
          arrive: { label: 'Em outro lugar, talvez', hint: 'Outra cidade, outro país: deixo a porta aberta.' },
        },
      },
      curiosite: {
        text: 'Uma vida que deu certo é mais…',
        choices: {
          tout_savoir: { label: 'Experimentar de tudo', hint: 'Várias profissões, várias vidas.' },
          sortie: { label: 'Escolher bem', hint: 'Poucas coisas, mas de verdade.' },
        },
      },
      fin: {
        text: 'Seu futuro, como você se prepara?',
        choices: {
          tot: { label: 'Eu planejo', hint: 'Um rumo, umas etapas, e eu sigo.' },
          on_verra: { label: 'Um dia de cada vez', hint: 'O resto vem depois.' },
        },
      },
    },
    summary: {
      envie: { verre: 'Tempo para as pessoas', activite: 'Projetos para tocar' },
      table: { lance: 'Você vai com tudo', ecoute: 'Você leva seu tempo para escolher' },
      quartier: { par_coeur: 'Você se vê aqui daqui a cinco anos', arrive: 'Talvez você se veja em outro lugar' },
      curiosite: { tout_savoir: 'Você quer experimentar de tudo', sortie: 'Você escolhe pouco, mas de verdade' },
      fin: { tot: 'Você prepara seu futuro', on_verra: 'Você vive um dia de cada vez' },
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
      answers: (agreed: number, answered: number): string => `Nesta mesa, hoje responderam como você a ${agreed} de ${answered} perguntas.`,
      answersHost: (agreed: number, answered: number): string => `Quem publicou este plano respondeu hoje como você a ${agreed} de ${answered} perguntas.`,
      careDaily: (n: number): string => (n === 1 ? 'Uma pessoa desta mesa visita o minimoa dela todos os dias. Como você.' : `${n} pessoas desta mesa visitam o minimoa delas todos os dias. Como você.`),
      careAhead: (n: number): string => (n === 1 ? 'Uma pessoa desta mesa cuida do minimoa dela antes de ele ter fome. Como você.' : `${n} pessoas desta mesa cuidam do minimoa delas antes de ele ter fome. Como você.`),
      hostKnows: 'Quem publicou este plano conhece todos os lugares. Você acabou de chegar. Deve combinar.',
      hostNew: 'Quem publicou este plano acabou de chegar. Você conhece todos os lugares. Deve combinar.',
      tableListens: 'Nesta mesa, o pessoal mais escuta. Você puxa os assuntos.',
      tableTalks: 'Alguém nesta mesa puxa os assuntos. Você escuta primeiro.',
    },
    story: {
      and: 'e',
      complement: (name: string, other: 'par_coeur' | 'arrive'): string => (other === 'par_coeur' ? `${name} conhece todos os lugares. Você acabou de chegar.` : `${name} acabou de chegar. Você conhece todos os lugares.`),
      answer: (names: string, tag: string, today: boolean): string => (today ? `${names} e você, hoje: ${tag}.` : `${names} e você, nos últimos dias: ${tag}.`),
      care: (names: string, you: boolean, value: string): string => {
        const who = you ? `${names} e você` : names;
        switch (value) {
          case 'quotidien': return `${who} visitam o próprio minimoa todos os dias. Gente confiável, ao que parece.`;
          case 'devance': return `${who} cuidam do próprio minimoa antes de ele ter fome. Gente prevenida.`;
          case 'matin': return `${who} cuidam do próprio minimoa de manhã. Ninguém vai estar com pressa hoje à noite.`;
          case 'journee': return `${who} cuidam do próprio minimoa durante o dia. Gente organizada.`;
          case 'soir': return `${who} cuidam do próprio minimoa à noite. Ninguém vai estar com pressa.`;
          case 'nourrir': return `${who} preferem dar comida para ele. Vai ter o que beliscar.`;
          case 'jouer': return `${who} preferem brincar com ele. Promete.`;
          case 'sieste': return `${who} preferem a soneca. Uma noite tranquila, então.`;
          default: return `${who} preferem os carinhos. Uma mesa fofa.`;
        }
      },
    },
    /** Fin de séance (lot 2) : part réelle d'une réponse dans la ville (la question n'a pas de point final). */
    todayIn: (city: string, pct: number, question: string): string => `Hoje em ${city}, ${pct}% responderam como você a “${question}”`,
    /** Souvenir d'un plan (`n` : places confirmées). */
    souvenir: (n: number, minimoa: string): string => `${n} ${n === 1 ? 'desconhecido' : 'desconhecidos'}, 0 silêncio constrangedor (segundo ${minimoa}).`,
    /** Licence ODbL : sous toute liste de lieux qui en vient. */
    osmAttribution: '© colaboradores do OpenStreetMap',
    placeRefused: {
      home: 'Um plano acontece num lugar público, nunca na casa de alguém. Sugira um bar, um café, um parque…',
      content: 'Esse lugar não passa. Informe só o nome e a rua.',
      far: 'Esse lugar está longe demais da sua cidade.',
      postcode: 'Adicione o código postal do lugar.',
      limit: 'Você já sugeriu três lugares hoje. Obrigado! Volte amanhã.',
    },
    storyShared: {
      complement: 'Nesta mesa, alguém conhece todos os lugares e alguém acabou de chegar.',
      answer: (n: number, tag: string, today: boolean): string => (today ? `${n} pessoas desta mesa responderam igual hoje: ${tag}.` : `${n} pessoas desta mesa responderam igual nos últimos dias: ${tag}.`),
      care: (n: number, value: string): string => {
        switch (value) {
          case 'quotidien': return `${n} pessoas desta mesa visitam o próprio minimoa todos os dias. Gente confiável, ao que parece.`;
          case 'devance': return `${n} pessoas desta mesa cuidam do próprio minimoa antes de ele ter fome. Gente prevenida.`;
          case 'matin': return `${n} pessoas desta mesa cuidam do próprio minimoa de manhã. Ninguém vai estar com pressa hoje à noite.`;
          case 'journee': return `${n} pessoas desta mesa cuidam do próprio minimoa durante o dia. Gente organizada.`;
          case 'soir': return `${n} pessoas desta mesa cuidam do próprio minimoa à noite. Ninguém vai estar com pressa.`;
          case 'nourrir': return `${n} pessoas desta mesa preferem dar comida para ele. Vai ter o que beliscar.`;
          case 'jouer': return `${n} pessoas desta mesa preferem brincar com ele. Promete.`;
          case 'sieste': return `${n} pessoas desta mesa preferem a soneca. Uma noite tranquila, então.`;
          default: return `${n} pessoas desta mesa preferem os carinhos. Uma mesa fofa.`;
        }
      },
    },
    /** D8 · Aperçu public : titre neutre d'un plan dont le titre n'est pas encore relu par l'équipe. */
    previewTitle: {
      bar: 'Um plano num bar',
      bistrot: 'Um plano num bistrô',
      cafe: 'Um plano num café',
      restaurant: 'Um plano num restaurante',
      cafe_jeux: 'Um plano num café de jogos',
      cinema: 'Um plano no cinema',
      musee: 'Um plano num museu',
      marche: 'Um plano na feira',
      parc: 'Um plano no parque',
      place: 'Um plano numa praça',
      balade: 'Um passeio',
    },
    known: {
      intro: 'Nino usa isso para te apresentar pessoas que querem a mesma vida. Ele nunca repete suas respostas: só diz o que vocês têm em comum.',
      seances: (n: number): string => (n === 0 ? 'Nenhuma sessão nos últimos 30 dias ainda.' : n === 1 ? '1 sessão nos últimos 30 dias.' : `${n} sessões nos últimos 30 dias.`),
      notYet: 'Nino ainda não sabe como você cuida dele: leva uma semana de cuidados.',
      care: {
        quotidien: 'Você visita ele todos os dias.',
        a_son_heure: 'Você visita ele no seu ritmo.',
        nourrir: 'Você mais dá comida para ele.',
        jouer: 'Você mais brinca com ele.',
        sieste: 'Você mais coloca ele para tirar uma soneca.',
        calin: 'Você mais faz carinho nele.',
        un_peu_de_tout: 'Você faz um pouco de tudo com ele.',
        matin: 'Mais de manhã.',
        journee: 'Mais durante o dia.',
        soir: 'Mais à noite.',
        devance: 'Você cuida dele antes de ele ter fome.',
        repond: 'Você atende quando ele precisa de você.',
      },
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
      plan_faces: 'Gezichten van bevestigde plekken, scherp voordat je je plek hebt',
      other_cities: 'De plannen in de andere open steden',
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
        text: 'Wat wil je nu van het leven?',
        choices: {
          verre: { label: 'Tijd voor mensen', hint: 'Lange avonden, vriendschappen die blijven.' },
          activite: { label: 'Projecten om te bouwen', hint: 'Vooruitgaan, iets maken, zien hoe ver je bent gekomen.' },
        },
      },
      table: {
        text: 'Er komt een grote beslissing aan. Hoe pak je het aan?',
        choices: {
          lance: { label: 'Ik ga ervoor', hint: 'Ik zie onderweg wel.' },
          ecoute: { label: 'Ik neem de tijd', hint: 'Ik luister, ik weeg af, dan kies ik.' },
        },
      },
      quartier: {
        text: 'Waar zie je jezelf over vijf jaar?',
        choices: {
          par_coeur: { label: 'Hier, dicht bij mijn wortels', hint: 'Mijn buurt, mijn mensen, mijn plekken.' },
          arrive: { label: 'Ergens anders, misschien', hint: 'Een andere stad, een ander land: de deur blijft open.' },
        },
      },
      curiosite: {
        text: 'Een geslaagd leven is vooral…',
        choices: {
          tout_savoir: { label: 'Alles proberen', hint: 'Meerdere banen, meerdere levens.' },
          sortie: { label: 'Goed kiezen', hint: 'Weinig dingen, maar helemaal.' },
        },
      },
      fin: {
        text: 'Hoe bereid je je toekomst voor?',
        choices: {
          tot: { label: 'Ik plan vooruit', hint: 'Een richting, een paar stappen, en daar hou ik me aan.' },
          on_verra: { label: 'Van dag tot dag', hint: 'De rest volgt vanzelf.' },
        },
      },
    },
    summary: {
      envie: { verre: 'Tijd voor mensen', activite: 'Projecten om te bouwen' },
      table: { lance: 'Je gaat ervoor', ecoute: 'Je neemt de tijd om te kiezen' },
      quartier: { par_coeur: 'Je ziet jezelf hier over vijf jaar', arrive: 'Misschien zie je jezelf ergens anders' },
      curiosite: { tout_savoir: 'Je wilt alles proberen', sortie: 'Je kiest weinig, maar helemaal' },
      fin: { tot: 'Je plant vooruit', on_verra: 'Je leeft van dag tot dag' },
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
      answers: (agreed: number, answered: number): string => `Aan deze tafel antwoordde men vandaag zoals jij op ${agreed} van de ${answered} vragen.`,
      answersHost: (agreed: number, answered: number): string => `Wie dit plan plaatste, antwoordde vandaag zoals jij op ${agreed} van de ${answered} vragen.`,
      careDaily: (n: number): string => (n === 1 ? 'Iemand aan deze tafel kijkt elke dag naar zijn minimoa om. Net als jij.' : `${n} mensen aan deze tafel kijken elke dag naar hun minimoa om. Net als jij.`),
      careAhead: (n: number): string => (n === 1 ? 'Iemand aan deze tafel zorgt voor zijn minimoa voordat hij honger krijgt. Net als jij.' : `${n} mensen aan deze tafel zorgen voor hun minimoa voordat hij honger krijgt. Net als jij.`),
      hostKnows: 'Wie dit plan plaatste, kent alle adresjes. Jij woont hier net. Dat zou moeten klikken.',
      hostNew: 'Wie dit plan plaatste, woont hier net. Jij kent alle adresjes. Dat zou moeten klikken.',
      tableListens: 'Aan deze tafel wordt vooral geluisterd. Jij begint over iets.',
      tableTalks: 'Iemand aan deze tafel begint over iets. Jij luistert eerst.',
    },
    story: {
      and: 'en',
      complement: (name: string, other: 'par_coeur' | 'arrive'): string => (other === 'par_coeur' ? `${name} kent alle adresjes. Jij woont hier net.` : `${name} woont hier net. Jij kent alle adresjes.`),
      answer: (names: string, tag: string, today: boolean): string => (today ? `${names} en jij, vandaag: ${tag}.` : `${names} en jij, de afgelopen dagen: ${tag}.`),
      care: (names: string, you: boolean, value: string): string => {
        const who = you ? `${names} en jij` : names;
        const hun = you ? 'jullie' : 'hun';
        switch (value) {
          case 'quotidien': return `${who} kijken elke dag naar ${hun} minimoa om. Betrouwbare mensen, zo te zien.`;
          case 'devance': return `${who} zorgen voor ${hun} minimoa voordat hij honger krijgt. Vooruitziende mensen.`;
          case 'matin': return `${who} zorgen ’s ochtends voor ${hun} minimoa. Niemand heeft vanavond haast.`;
          case 'journee': return `${who} zorgen overdag voor ${hun} minimoa. Georganiseerde mensen.`;
          case 'soir': return `${who} zorgen ’s avonds voor ${hun} minimoa. Niemand heeft haast.`;
          case 'nourrir': return `${who} geven ${hun} minimoa vooral eten. Er komt wat te knabbelen.`;
          case 'jouer': return `${who} spelen vooral met ${hun} minimoa. Dat belooft wat.`;
          case 'sieste': return `${who} laten ${hun} minimoa vooral een dutje doen. Een rustige avond dus.`;
          default: return `${who} geven ${hun} minimoa vooral knuffels. Een lieve tafel.`;
        }
      },
    },
    /** Fin de séance (lot 2) : part réelle d'une réponse dans la ville (la question n'a pas de point final). */
    todayIn: (city: string, pct: number, question: string): string => `Vandaag in ${city} antwoordde ${pct}% zoals jij op ‘${question}’`,
    /** Souvenir d'un plan (`n` : places confirmées). */
    souvenir: (n: number, minimoa: string): string => `${n} ${n === 1 ? 'onbekende' : 'onbekenden'}, 0 ongemakkelijke stiltes (volgens ${minimoa}).`,
    /** Licence ODbL : sous toute liste de lieux qui en vient. */
    osmAttribution: '© OpenStreetMap-bijdragers',
    placeRefused: {
      home: 'Een plan vindt plaats op een openbare plek, nooit bij iemand thuis. Stel een bar, een café, een park voor…',
      content: 'Deze plek kan niet. Geef alleen de naam en de straat.',
      far: 'Deze plek ligt te ver van je stad.',
      postcode: 'Voeg de postcode van de plek toe.',
      limit: 'Je hebt vandaag al drie plekken voorgesteld. Bedankt! Kom morgen terug.',
    },
    storyShared: {
      complement: 'Aan deze tafel kent iemand alle adresjes en woont iemand hier net.',
      answer: (n: number, tag: string, today: boolean): string => (today ? `${n} mensen aan deze tafel antwoordden vandaag hetzelfde: ${tag}.` : `${n} mensen aan deze tafel antwoordden de afgelopen dagen hetzelfde: ${tag}.`),
      care: (n: number, value: string): string => {
        switch (value) {
          case 'quotidien': return `${n} mensen aan deze tafel kijken elke dag naar hun minimoa om. Betrouwbare mensen, zo te zien.`;
          case 'devance': return `${n} mensen aan deze tafel zorgen voor hun minimoa voordat hij honger krijgt. Vooruitziende mensen.`;
          case 'matin': return `${n} mensen aan deze tafel zorgen ’s ochtends voor hun minimoa. Niemand heeft vanavond haast.`;
          case 'journee': return `${n} mensen aan deze tafel zorgen overdag voor hun minimoa. Georganiseerde mensen.`;
          case 'soir': return `${n} mensen aan deze tafel zorgen ’s avonds voor hun minimoa. Niemand heeft haast.`;
          case 'nourrir': return `${n} mensen aan deze tafel geven hun minimoa vooral eten. Er komt wat te knabbelen.`;
          case 'jouer': return `${n} mensen aan deze tafel spelen vooral met hun minimoa. Dat belooft wat.`;
          case 'sieste': return `${n} mensen aan deze tafel laten hun minimoa vooral een dutje doen. Een rustige avond dus.`;
          default: return `${n} mensen aan deze tafel geven hun minimoa vooral knuffels. Een lieve tafel.`;
        }
      },
    },
    /** D8 · Aperçu public : titre neutre d'un plan dont le titre n'est pas encore relu par l'équipe. */
    previewTitle: {
      bar: 'Een plan in een bar',
      bistrot: 'Een plan in een bistro',
      cafe: 'Een plan in een café',
      restaurant: 'Een plan in een restaurant',
      cafe_jeux: 'Een plan in een spelletjescafé',
      cinema: 'Een plan in de bioscoop',
      musee: 'Een plan in een museum',
      marche: 'Een plan op de markt',
      parc: 'Een plan in het park',
      place: 'Een plan op een plein',
      balade: 'Een wandeling',
    },
    known: {
      intro: 'Nino gebruikt dit om je voor te stellen aan mensen die hetzelfde leven willen. Hij herhaalt nooit je antwoorden: hij zegt alleen wat jullie gemeen hebben.',
      seances: (n: number): string => (n === 0 ? 'Nog geen sessie in de afgelopen 30 dagen.' : n === 1 ? '1 sessie in de afgelopen 30 dagen.' : `${n} sessies in de afgelopen 30 dagen.`),
      notYet: 'Nino weet nog niet hoe je voor hem zorgt: daar is een week zorg voor nodig.',
      care: {
        quotidien: 'Je kijkt elke dag naar hem om.',
        a_son_heure: 'Je kijkt naar hem om op je eigen tempo.',
        nourrir: 'Je geeft hem vooral eten.',
        jouer: 'Je speelt vooral met hem.',
        sieste: 'Je laat hem vooral een dutje doen.',
        calin: 'Je geeft hem vooral knuffels.',
        un_peu_de_tout: 'Je doet van alles een beetje met hem.',
        matin: 'Vooral ’s ochtends.',
        journee: 'Vooral overdag.',
        soir: 'Vooral ’s avonds.',
        devance: 'Je zorgt voor hem voordat hij honger krijgt.',
        repond: 'Je reageert als hij je nodig heeft.',
      },
    },
  },
});
