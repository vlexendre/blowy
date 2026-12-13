/**
 * Accueil (V7-Accueil) : la scène du minimoa (humeur, bulle, soins), la séance du jour et sa série ; plus l'écran
 * d'avant-demande des notifications, montré une fois depuis l'accueil.
 */

import { TODO } from '@blowy/content';
import { messages, plural } from './runtime';

export const accueil = messages({
  fr: {
    /** Salut sobre (5 h – 18 h, puis le soir), en tête d'Accueil, Quartier, Moi. */
    greet: (evening: boolean, name: string): string => (name ? `${evening ? 'Bonsoir' : 'Bonjour'}, ${name}` : evening ? 'Bonsoir' : 'Bonjour'),
    /** Puce d'humeur du panneau (jamais de bouderie à l'écran). */
    mood: { great: 'En pleine forme', calm: 'Tranquille', content: 'Content', thrilled: 'Tout content', asleep: 'Fait la sieste' },
    wardrobe: 'Garde-robe',
    wardrobeA11y: 'Ouvrir la garde-robe',
    /** Touché, le minimoa reçoit un câlin. */
    petA11yCuddle: (pet: string): string => `${pet}. Touche-le pour un câlin`,
    /** Il s'est endormi au repos : « Le réveiller » à la place des soins (le toucher le réveille aussi). */
    wake: 'Le réveiller',
    wakeA11y: (pet: string): string => `Réveiller ${pet}`,
    /** Bulles à côté de la série. */
    sleepLine: 'Zzz…',
    restLine: 'Bien joué. À\u00A0demain !',
    /** Bulle quand la séance du jour attend. */
    questionsLine: (n: number): string => `J’ai ${n} questions pour toi.`,
    /** Bloc de la séance du jour (V7-Accueil). */
    seanceKicker: 'Séance du jour · 2 min',
    seanceTitle: 'Ta séance du jour',
    seanceLine: 'Chaque réponse précise ta vision.',
    /** W-Accueil : « 5 questions du jour », bouton « Répondre ». */
    seanceQuestions: (n: number): string => `${n} questions du jour`,
    answer: 'Répondre',
    /** Jauge sous un soin (W-Soin) : « Faim : 82 % ». */
    needA11y: (name: string, value: number): string => `${name} : ${value} %`,
    /** Tuiles de W-Soin (le geste, à l'infinitif court) et la quatrième, « Habiller » → la garde-robe. */
    tiles: { feed: 'Nourrir', play: 'Jouer', nap: 'Coucher', cuddle: 'Câlin' },
    /** Les trois jauges de W-Soin. */
    gauges: { hunger: 'Faim', mood: 'Jeu', energy: 'Sommeil' },
    seanceDone: 'Séance faite',
    seanceError: 'La séance du jour ne s’affiche pas pour l’instant.',
    /** Retour dans l'app (rare) : il fait coucou. */
    hello: 'Te revoilà !',
    careError: 'Ça n’a pas marché. Réessaie.',
    /** Chargement raté : jamais le message brut de l'erreur. */
    loadError: 'Ça n’a pas chargé.',
    loadErrorText: 'Vérifie ta connexion, puis réessaie.',
    retry: 'Réessayer',
    streak: (n: number): string => `${n} ${plural(n, { one: 'jour', other: 'jours' })} d’affilée`,
    streakA11y: (n: number): string => `Ta série : ${n} ${plural(n, { one: 'jour', other: 'jours' })} d’affilée. Ouvrir la série`,
    start: 'Commencer',
    /**
     * Avant la demande de notifications du téléphone (`/pet/notifications`, une fois, App Review 4.5.4) : ce qu'elles
     * apportent, un seul bouton qui ouvre la demande du système (HIG), et ce qui se passe si on refuse.
     */
    notifIntro: {
      host: 'Je te préviens quand quelqu’un te fait signe ?',
      highlight: 'quelqu’un te fait signe',
      app: 'Minimoa',
      previewA11y: 'Exemples de notifications de ton minimoa.',
      items: (pet: string) => [
        { title: 'Quelqu’un te fait signe', body: `${pet} a croisé un minimoa compatible.`, time: 'maintenant' },
        { title: 'Ta séance t’attend', body: `${pet} a 5 questions pour toi, quand tu veux.`, time: '20 h' },
        { title: 'Léa t’a écrit', body: 'Dimanche, marché puis café ?', time: '9 h' },
      ],
      line: '3 par jour au plus hors messages, jamais la nuit. Tu choisis quoi recevoir dans Moi › Réglages.',
      cta: 'Continuer',
      refuseNote: 'Sinon, les nouvelles t’attendront dans l’app.',
      denied: 'D’accord. Tu pourras les activer plus tard dans Moi › Réglages › Notifications.',
      /** W-A7 : le minimoa surpris dans son halo, le titre et la phrase. */
      title: 'IL TE DIT QUAND IL A QUELQU’UN',
      text: 'Une présentation, un bonjour accepté, un message. Trois alertes par jour au plus, hors messages.',
    },
  },
  en: {
    /** Salut sobre (5 h – 18 h, puis le soir), en tête d'Accueil, Quartier, Moi. */
    greet: (evening: boolean, name: string): string => (name ? `${evening ? 'Good evening' : 'Hello'}, ${name}` : evening ? 'Good evening' : 'Hello'),
    mood: { great: 'Full of beans', calm: 'Taking it easy', content: 'Happy', thrilled: 'Delighted', asleep: 'Napping' },
    wardrobe: 'Wardrobe',
    wardrobeA11y: 'Open the wardrobe',
    petA11yCuddle: (pet: string): string => `${pet}. Tap for a cuddle`,
    wake: 'Wake it up',
    wakeA11y: (pet: string): string => `Wake ${pet} up`,
    sleepLine: 'Zzz…',
    restLine: 'Well done. See you tomorrow!',
    questionsLine: (n: number): string => `I have ${n} questions for you.`,
    seanceKicker: 'Today’s session · 2 min',
    seanceTitle: 'Today’s session',
    seanceLine: 'Every answer sharpens your vision.',
    seanceQuestions: (n: number): string => `${n} ${plural(n, { one: 'question', other: 'questions' })} for today`,
    answer: 'Answer',
    needA11y: (name: string, value: number): string => `${name}: ${value}%`,
    /** Tuiles de W-Soin (le geste, à l'infinitif court) et la quatrième, « Habiller » → la garde-robe. */
    tiles: { feed: 'Feed', play: 'Play', nap: 'Bedtime', cuddle: 'Cuddle' },
    /** Les trois jauges de W-Soin. */
    gauges: { hunger: 'Hunger', mood: 'Play', energy: 'Sleep' },
    seanceDone: 'Session done',
    seanceError: 'Today’s session can’t be shown right now.',
    hello: 'You’re back!',
    careError: 'That didn’t work. Try again.',
    loadError: 'That didn’t load.',
    loadErrorText: 'Check your connection, then try again.',
    retry: 'Try again',
    streak: (n: number): string => `${n}-day streak`,
    streakA11y: (n: number): string => `Your streak: ${n} ${n === 1 ? 'day' : 'days'} in a row. Open your streak`,
    start: 'Start',
    notifIntro: {
      host: 'Shall I let you know when someone waves at you?',
      highlight: 'someone waves at you',
      app: 'Minimoa',
      previewA11y: 'Examples of notifications from your minimoa.',
      items: (pet: string) => [
        { title: 'Someone is waving at you', body: `${pet} met a compatible minimoa.`, time: 'now' },
        { title: 'Your session is waiting', body: `${pet} has 5 questions for you, whenever you like.`, time: '8 PM' },
        { title: 'Léa wrote to you', body: 'Sunday: market, then coffee?', time: '9 AM' },
      ],
      line: '3 a day at most besides messages, never at night. You choose what you get in Me › Settings.',
      cta: 'Continue',
      refuseNote: 'If not, news will wait for you in the app.',
      denied: 'Okay. You can turn them on later in Me › Settings › Notifications.',
      title: 'HE TELLS YOU WHEN HE HAS SOMEONE',
      text: 'An introduction, an accepted hello, a message. Three alerts a day at most, not counting messages.',
    },
  },
  es: {
    /** Salut sobre (5 h – 18 h, puis le soir), en tête d'Accueil, Quartier, Moi. */
    greet: (evening: boolean, name: string): string => (name ? `${evening ? 'Buenas noches' : 'Hola'}, ${name}` : evening ? 'Buenas noches' : 'Hola'),
    mood: { great: 'En plena forma', calm: 'Tranquilo', content: 'Contento', thrilled: 'Muy contento', asleep: 'Echando la siesta' },
    wardrobe: 'Armario',
    wardrobeA11y: 'Abrir el armario',
    petA11yCuddle: (pet: string): string => `${pet}. Tócalo para darle un mimo`,
    wake: 'Despertarlo',
    wakeA11y: (pet: string): string => `Despertar a ${pet}`,
    sleepLine: 'Zzz…',
    restLine: 'Bien hecho. ¡Hasta mañana!',
    questionsLine: (n: number): string => `Tengo ${n} preguntas para ti.`,
    seanceKicker: 'Sesión del día · 2 min',
    seanceTitle: 'Tu sesión del día',
    seanceLine: 'Cada respuesta afina tu visión.',
    seanceQuestions: (n: number): string => `${n} ${plural(n, { one: 'pregunta', other: 'preguntas' })} del día`,
    answer: 'Responder',
    needA11y: (name: string, value: number): string => `${name}: ${value} %`,
    /** Tuiles de W-Soin (le geste, à l'infinitif court) et la quatrième, « Habiller » → la garde-robe. */
    tiles: { feed: 'Comer', play: 'Jugar', nap: 'Dormir', cuddle: 'Mimos' },
    /** Les trois jauges de W-Soin. */
    gauges: { hunger: 'Hambre', mood: 'Juego', energy: 'Sueño' },
    seanceDone: 'Sesión hecha',
    seanceError: 'La sesión del día no se puede mostrar ahora mismo.',
    hello: '¡Ya volviste!',
    careError: 'No ha funcionado. Inténtalo de nuevo.',
    loadError: 'No se ha cargado.',
    loadErrorText: 'Comprueba tu conexión y vuelve a intentarlo.',
    retry: 'Reintentar',
    streak: (n: number): string => `${n} ${n === 1 ? 'día' : 'días'} seguidos`,
    streakA11y: (n: number): string => `Tu racha: ${n} ${n === 1 ? 'día' : 'días'} seguidos. Abrir la racha`,
    start: 'Empezar',
    notifIntro: {
      host: '¿Te aviso cuando alguien te diga hola?',
      highlight: 'alguien te diga hola',
      app: 'Minimoa',
      previewA11y: 'Ejemplos de notificaciones de tu minimoa.',
      items: (pet: string) => [
        { title: 'Alguien te dice hola', body: `${pet} se ha cruzado con un minimoa compatible.`, time: 'ahora' },
        { title: 'Tu sesión te espera', body: `${pet} tiene 5 preguntas para ti, cuando quieras.`, time: '20:00' },
        { title: 'Léa te ha escrito', body: '¿El domingo, mercado y luego café?', time: '9:00' },
      ],
      line: 'Como mucho 3 al día sin contar los mensajes, nunca de noche. Tú eliges qué recibir en Yo › Ajustes.',
      cta: 'Continuar',
      refuseNote: 'Si no, las novedades te esperarán en la app.',
      denied: 'Vale. Podrás activarlas más tarde en Yo › Ajustes › Notificaciones.',
      title: 'TE AVISA CUANDO TIENE A ALGUIEN',
      text: 'Una presentación, un hola aceptado, un mensaje. Tres avisos al día como mucho, sin contar los mensajes.',
    },
  },
  pt: {
    /** Salut sobre (5 h – 18 h, puis le soir), en tête d'Accueil, Quartier, Moi. */
    greet: (evening: boolean, name: string): string => (name ? `${evening ? 'Boa noite' : 'Bom dia'}, ${name}` : evening ? 'Boa noite' : 'Bom dia'),
    mood: { great: 'Em plena forma', calm: 'Tranquilo', content: 'Contente', thrilled: 'Todo contente', asleep: 'Tirando um cochilo' },
    wardrobe: 'Guarda-roupa',
    wardrobeA11y: 'Abrir o guarda-roupa',
    petA11yCuddle: (pet: string): string => `${pet}. Toque para um carinho`,
    wake: 'Acordá-lo',
    wakeA11y: (pet: string): string => `Acordar ${pet}`,
    sleepLine: 'Zzz…',
    restLine: 'Mandou bem. Até amanhã!',
    questionsLine: (n: number): string => `Tenho ${n} perguntas para você.`,
    seanceKicker: 'Sessão do dia · 2 min',
    seanceTitle: 'Sua sessão do dia',
    seanceLine: 'Cada resposta deixa sua visão mais clara.',
    seanceQuestions: (n: number): string => `${n} ${plural(n, { one: 'pergunta', other: 'perguntas' })} do dia`,
    answer: 'Responder',
    needA11y: (name: string, value: number): string => `${name}: ${value}%`,
    /** Tuiles de W-Soin (le geste, à l'infinitif court) et la quatrième, « Habiller » → la garde-robe. */
    tiles: { feed: 'Comer', play: 'Brincar', nap: 'Dormir', cuddle: 'Carinho' },
    /** Les trois jauges de W-Soin. */
    gauges: { hunger: 'Fome', mood: 'Brincar', energy: 'Sono' },
    seanceDone: 'Sessão feita',
    seanceError: 'A sessão do dia não aparece agora.',
    hello: 'Você voltou!',
    careError: 'Não deu certo. Tente de novo.',
    loadError: 'Não carregou.',
    loadErrorText: 'Verifique sua conexão e tente de novo.',
    retry: 'Tentar de novo',
    streak: (n: number): string => `${n} ${n === 1 ? 'dia' : 'dias'} seguidos`,
    streakA11y: (n: number): string => `Sua sequência: ${n} ${n === 1 ? 'dia' : 'dias'} seguidos. Abrir a sequência`,
    start: 'Começar',
    notifIntro: {
      host: 'Te aviso quando alguém acenar para você?',
      highlight: 'alguém acenar para você',
      app: 'Minimoa',
      previewA11y: 'Exemplos de notificações do seu minimoa.',
      items: (pet: string) => [
        { title: 'Alguém está acenando para você', body: `${pet} cruzou com um minimoa compatível.`, time: 'agora' },
        { title: 'Sua sessão está esperando', body: `${pet} tem 5 perguntas para você, quando quiser.`, time: '20h' },
        { title: 'Léa te escreveu', body: 'Domingo: feira e depois um café?', time: '9h' },
      ],
      line: 'No máximo 3 por dia fora as mensagens, nunca à noite. Você escolhe o que receber em Eu › Ajustes.',
      cta: 'Continuar',
      refuseNote: 'Se não, as novidades vão te esperar no app.',
      denied: 'Tudo bem. Você pode ativar depois em Eu › Ajustes › Notificações.',
      title: 'ELE TE AVISA QUANDO TEM ALGUÉM',
      text: 'Uma apresentação, um oi aceito, uma mensagem. No máximo três alertas por dia, sem contar as mensagens.',
    },
  },
  nl: {
    /** Salut sobre (5 h – 18 h, puis le soir), en tête d'Accueil, Quartier, Moi. */
    greet: (evening: boolean, name: string): string => (name ? `${evening ? 'Goedenavond' : 'Hallo'}, ${name}` : evening ? 'Goedenavond' : 'Hallo'),
    mood: { great: 'Topfit', calm: 'Rustig', content: 'Blij', thrilled: 'Heel blij', asleep: 'Doet een dutje' },
    wardrobe: 'Garderobe',
    wardrobeA11y: 'Garderobe openen',
    petA11yCuddle: (pet: string): string => `${pet}. Tik voor een knuffel`,
    wake: 'Wakker maken',
    wakeA11y: (pet: string): string => `${pet} wakker maken`,
    sleepLine: 'Zzz…',
    restLine: 'Goed gedaan. Tot morgen!',
    questionsLine: (n: number): string => `Ik heb ${n} vragen voor je.`,
    seanceKicker: 'Sessie van vandaag · 2 min',
    seanceTitle: 'Je sessie van vandaag',
    seanceLine: 'Elk antwoord scherpt je visie aan.',
    seanceQuestions: (n: number): string => `${n} ${plural(n, { one: 'vraag', other: 'vragen' })} van vandaag`,
    answer: 'Antwoorden',
    needA11y: (name: string, value: number): string => `${name}: ${value}%`,
    /** Tuiles de W-Soin (le geste, à l'infinitif court) et la quatrième, « Habiller » → la garde-robe. */
    tiles: { feed: 'Eten', play: 'Spelen', nap: 'Slapen', cuddle: 'Knuffel' },
    /** Les trois jauges de W-Soin. */
    gauges: { hunger: 'Honger', mood: 'Spel', energy: 'Slaap' },
    seanceDone: 'Sessie gedaan',
    seanceError: 'De sessie van vandaag is nu niet te zien.',
    hello: 'Daar ben je weer!',
    careError: 'Dat lukte niet. Probeer het opnieuw.',
    loadError: 'Dat is niet geladen.',
    loadErrorText: 'Controleer je verbinding en probeer het opnieuw.',
    retry: 'Opnieuw',
    streak: (n: number): string => `${n} ${n === 1 ? 'dag' : 'dagen'} op rij`,
    streakA11y: (n: number): string => `Je reeks: ${n} ${n === 1 ? 'dag' : 'dagen'} op rij. Reeks openen`,
    start: 'Beginnen',
    notifIntro: {
      host: 'Zal ik het je laten weten als iemand naar je zwaait?',
      highlight: 'iemand naar je zwaait',
      app: 'Minimoa',
      previewA11y: 'Voorbeelden van meldingen van je minimoa.',
      items: (pet: string) => [
        { title: 'Iemand zwaait naar je', body: `${pet} kwam een minimoa tegen die bij je past.`, time: 'nu' },
        { title: 'Je sessie wacht op je', body: `${pet} heeft 5 vragen voor je, wanneer je wilt.`, time: '20:00' },
        { title: 'Léa heeft je geschreven', body: 'Zondag markt en daarna koffie?', time: '9:00' },
      ],
      line: 'Hooguit 3 per dag naast berichten, nooit ’s nachts. Je kiest zelf wat je krijgt in Ik › Instellingen.',
      cta: 'Doorgaan',
      refuseNote: 'Zo niet, dan wacht het nieuws op je in de app.',
      denied: 'Oké. Je kunt ze later aanzetten in Ik › Instellingen › Meldingen.',
      title: 'HIJ ZEGT HET ALS HIJ IEMAND HEEFT',
      text: 'Een voorstelling, een geaccepteerde hallo, een bericht. Hooguit drie meldingen per dag, berichten niet meegeteld.',
    },
  },
});
