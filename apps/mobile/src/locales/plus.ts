/**
 * Textes de la feuille Minimoa+ (« Moi › Minimoa+ », points d'entrée `openPlus`). Les faits (offres,
 * avantages, frise de l'essai, mentions, nombre de personnes compatibles) viennent de l'API dans la langue de l'app ;
 * ici, seulement ce que l'app compose elle-même. Un prix n'est jamais écrit dans une phrase : il arrive mis en forme.
 */

import { TODO } from '@blowy/content';
import { messages, plural } from './runtime';

export const plus = messages({
  fr: {
    /** Feuille W-B8 : « Vois plus loin », trois avantages, trois offres, renouvellement (App Store 3.1.2). */
    nuit: {
      headline: 'Vois plus loin',
      perks: {
        people_around: ['Vois qui est autour', 'La carte des minimoas compatibles'],
        wider_radius: ['Jusqu’à 20 km', 'Au lieu de 10'],
        change_city: ['Change de ville', 'Cherche là où tu vas vivre'],
      } as Record<'people_around' | 'wider_radius' | 'change_city', readonly [string, string]>,
      tile: { year: '1 an', month: '1 mois', week: '1 semaine' },
      trialLine: (n: number) => `${n} jours offerts`,
      noTrial: 'sans essai',
      renewal: {
        year: (p: string) => `${p} par an`,
        month: (p: string) => `${p} par mois`,
        week: (p: string) => `${p} par semaine`,
      },
      /** Avec un essai : « Puis 59,99 € par an ». */
      then: (renewal: string) => `Puis ${renewal}`,
      renewalRest: '. Renouvellement automatique, résiliable à tout moment dans les réglages de l’App Store.',
      renewalRestToday: ', payé aujourd’hui. Renouvellement automatique, résiliable à tout moment dans les réglages de l’App Store.',
      tryFor: (n: number) => `Essayer ${n} jours`,
      /** W-B8 : « 3 minimoas compatibles entre 10 et 20 km » (nombre réel du serveur). */
      headlineCount: (n: number, from: number, to: number) => `${n} ${plural(n, { one: 'minimoa compatible', other: 'minimoas compatibles' })} entre ${from} et ${to} km`,
      lockA11y: 'Minimoa+',
      timelineLabel: 'Ton essai',
      today: 'Aujourd’hui',
      todayWhat: 'Tout est ouvert, gratuit',
      remindWhat: (pet: string) => `${pet} te prévient`,
      planName: (tile: string) => `Minimoa+ · ${tile}`,
      /** Sous le nom de la formule, sans essai (W-B8). */
      paidToday: 'Payé aujourd’hui',
      perMonth: (p: string) => `soit ${p} par mois`,
      more: 'Voir les autres formules',
      /** Ligne légale avec un essai : « Gratuit 7 jours, puis 59,99 € par an. Renouvellement… ». */
      freeThen: (n: number, renewal: string) => `Gratuit ${n} ${plural(n, { one: 'jour', other: 'jours' })}, puis ${renewal}`,
      open: {
        title: 'C’est ouvert',
        text: (pet: string, km: number) => `${pet} cherche maintenant jusqu’à ${km} km. La carte est à toi, et tu peux changer de ville.`,
        until: (end: string) => `Gratuit jusqu’au ${end}.`,
        remind: (pet: string, day: string) => `${pet} te prévient le ${day}.`,
        cta: 'Voir qui est autour',
        petA11y: (pet: string) => `${pet}, ravi`,
      },
    },
    plans: {
      title: 'MINIMOA+',
      subscribe: 'S’abonner',
      restore: 'Restaurer',
      offerA11y: (name: string, price: string, line: string, badge: string | null) => [name, price, line, badge].filter(Boolean).join(', '),
    },
    offersLabel: 'Choisis ton abonnement',
    cta: {
      retry: 'Réessayer',
    },
    status: {
      pending:
        'Achat en attente de validation (contrôle parental ou paiement à confirmer). Minimoa+ s’ouvrira tout seul.',
      welcome: (pet: string) => `Bienvenue dans Minimoa+. ${pet} a déjà sorti ses objets premium.`,
      failed: 'L’achat n’a pas abouti. Rien n’a été facturé. Réessaie dans un instant.',
      activation:
        'Ton achat est passé chez Apple, mais on n’a pas pu l’activer. Touche « Restaurer mes achats » dans un instant.',
      restored: 'Achats restaurés : Minimoa+ est ouvert.',
      restoreNone: 'Aucun abonnement à restaurer sur ce compte Apple.',
      restoreError: 'La restauration n’a pas abouti. Réessaie.',
      loadError: 'Impossible de charger l’offre. Vérifie ta connexion.',
      pricesError: 'L’App Store ne répond pas : pas de prix pour l’instant. Réessaie.',
      noOffers: 'Les offres ne sont pas disponibles pour l’instant. Réessaie plus tard.',
      unavailable: 'L’abonnement se prend pour l’instant sur iPhone, dans l’app.',
      simulated: 'Mode dev : achat simulé, rien n’est facturé.',
    },
    member: {
      title: 'Tu as Minimoa+',
      fallback: 'Ton abonnement est actif.',
      manage: 'Gérer mon abonnement',
    },
    /**
     * Sous le bouton d'achat, dans la barre fixe : la date du premier paiement (l'essai et le prix sont dans le bouton),
     * le renouvellement automatique et où annuler (Apple 3.1.2 ; la mention complète est sur la page « Conditions de
     * Minimoa+ »). Le prix vient de l'App Store.
     */
    links: { terms: 'Conditions', privacy: 'Confidentialité', plusTerms: 'Conditions de Minimoa+' },
    /**
     * Avantages en bref, une ligne chacun sur deux colonnes (l'API donne la phrase longue, lue par le lecteur d'écran).
     * La carte compte pour deux : toute la carte, et changer de ville.
     */
  } as const,
  en: {
    nuit: {
      headline: 'See further',
      perks: {
        people_around: ['See who’s around', 'The map of compatible minimoas'],
        wider_radius: ['Up to 20 km', 'Instead of 10'],
        change_city: ['Change city', 'Look where you’re going to live'],
      } as Record<'people_around' | 'wider_radius' | 'change_city', readonly [string, string]>,
      tile: { year: '1 year', month: '1 month', week: '1 week' },
      trialLine: (n: number) => `${n} days free`,
      noTrial: 'no trial',
      renewal: {
        year: (p: string) => `${p} per year`,
        month: (p: string) => `${p} per month`,
        week: (p: string) => `${p} per week`,
      },
      then: (renewal: string) => `Then ${renewal}`,
      renewalRest: '. Renews automatically, cancel anytime in your App Store settings.',
      renewalRestToday: ', charged today. Renews automatically, cancel anytime in your App Store settings.',
      tryFor: (n: number) => `Try ${n} days`,
      headlineCount: (n: number, from: number, to: number) => `${n} compatible ${plural(n, { one: 'minimoa', other: 'minimoas' })} between ${from} and ${to} km`,
      lockA11y: 'Minimoa+',
      timelineLabel: 'Your trial',
      today: 'Today',
      todayWhat: 'Everything unlocked, free',
      remindWhat: (pet: string) => `${pet} reminds you`,
      planName: (tile: string) => `Minimoa+ · ${tile}`,
      paidToday: 'Paid today',
      perMonth: (p: string) => `just ${p} per month`,
      more: 'See other plans',
      freeThen: (n: number, renewal: string) => `Free for ${n} ${plural(n, { one: 'day', other: 'days' })}, then ${renewal}`,
      open: {
        title: 'It’s open',
        text: (pet: string, km: number) => `${pet} now looks up to ${km} km away. The map is yours, and you can change city.`,
        until: (end: string) => `Free until ${end}.`,
        remind: (pet: string, day: string) => `${pet} will remind you on the ${day}.`,
        cta: 'See who’s around',
        petA11y: (pet: string) => `${pet}, delighted`,
      },
    },
    plans: {
      title: 'MINIMOA+',
      subscribe: 'Subscribe',
      restore: 'Restore',
      offerA11y: (name: string, price: string, line: string, badge: string | null) => [name, price, line, badge].filter(Boolean).join(', '),
    },
    offersLabel: 'Choose your subscription',
    cta: {
      retry: 'Try again',
    },
    status: {
      pending:
        'Purchase awaiting approval (parental control or payment to confirm). Minimoa+ will unlock on its own.',
      welcome: (pet: string) => `Welcome to Minimoa+. ${pet} has already got the premium items out.`,
      failed: 'The purchase didn’t go through. Nothing was charged. Try again in a moment.',
      activation:
        'Your purchase went through with Apple, but we couldn’t activate it. Tap “Restore purchases” in a moment.',
      restored: 'Purchases restored: Minimoa+ is unlocked.',
      restoreNone: 'No subscription to restore on this Apple Account.',
      restoreError: 'Restoring didn’t go through. Try again.',
      loadError: 'Couldn’t load the offer. Check your connection.',
      pricesError: 'The App Store isn’t responding: no prices for now. Try again.',
      noOffers: 'The plans aren’t available right now. Try again later.',
      unavailable: 'For now, you can subscribe on iPhone, in the app.',
      simulated: 'Dev mode: simulated purchase, nothing is charged.',
    },
    member: {
      title: 'You have Minimoa+',
      fallback: 'Your subscription is active.',
      manage: 'Manage my subscription',
    },
    links: { terms: 'Terms', privacy: 'Privacy', plusTerms: 'Minimoa+ terms' },
  },
  es: {
    nuit: {
      headline: 'Mira más lejos',
      perks: {
        people_around: ['Mira quién hay cerca', 'El mapa de los minimoas compatibles'],
        wider_radius: ['Hasta 20 km', 'En lugar de 10'],
        change_city: ['Cambia de ciudad', 'Busca donde vas a vivir'],
      } as Record<'people_around' | 'wider_radius' | 'change_city', readonly [string, string]>,
      tile: { year: '1 año', month: '1 mes', week: '1 semana' },
      trialLine: (n: number) => `${n} días gratis`,
      noTrial: 'sin días gratis',
      renewal: {
        year: (p: string) => `${p} al año`,
        month: (p: string) => `${p} al mes`,
        week: (p: string) => `${p} a la semana`,
      },
      then: (renewal: string) => `Después ${renewal}`,
      renewalRest: '. Renovación automática, cancelable en cualquier momento en los ajustes del App Store.',
      renewalRestToday: ', cobrado hoy. Renovación automática, cancelable en cualquier momento en los ajustes del App Store.',
      tryFor: (n: number) => `Probar ${n} días`,
      headlineCount: (n: number, from: number, to: number) => `${n} ${plural(n, { one: 'minimoa compatible', other: 'minimoas compatibles' })} entre ${from} y ${to} km`,
      lockA11y: 'Minimoa+',
      timelineLabel: 'Tu prueba gratis',
      today: 'Hoy',
      todayWhat: 'Todo abierto, gratis',
      remindWhat: (pet: string) => `${pet} te avisa`,
      planName: (tile: string) => `Minimoa+ · ${tile}`,
      paidToday: 'Pagado hoy',
      perMonth: (p: string) => `o sea ${p} al mes`,
      more: 'Ver otros planes',
      freeThen: (n: number, renewal: string) => `Gratis ${n} ${plural(n, { one: 'día', other: 'días' })}, después ${renewal}`,
      open: {
        title: 'Ya está abierto',
        text: (pet: string, km: number) => `${pet} ahora busca hasta ${km} km. El mapa es tuyo y puedes cambiar de ciudad.`,
        until: (end: string) => `Gratis hasta el ${end}.`,
        remind: (pet: string, day: string) => `${pet} te avisa el ${day}.`,
        cta: 'Ver quién hay cerca',
        petA11y: (pet: string) => `${pet}, encantado`,
      },
    },
    plans: {
      title: 'MINIMOA+',
      subscribe: 'Suscribirme',
      restore: 'Restaurar',
      offerA11y: (name: string, price: string, line: string, badge: string | null) => [name, price, line, badge].filter(Boolean).join(', '),
    },
    offersLabel: 'Elige tu suscripción',
    cta: {
      retry: 'Reintentar',
    },
    status: {
      pending:
        'Compra pendiente de aprobación (control parental o pago por confirmar). Minimoa+ se activará solo.',
      welcome: (pet: string) => `Te damos la bienvenida a Minimoa+. ${pet} ya ha sacado sus objetos premium.`,
      failed: 'La compra no se ha completado. No se ha cobrado nada. Inténtalo de nuevo en un momento.',
      activation:
        'Tu compra se ha hecho en Apple, pero no hemos podido activarla. Toca «Restaurar compras» en un momento.',
      restored: 'Compras restauradas: Minimoa+ está activo.',
      restoreNone: 'No hay ninguna suscripción que restaurar en esta cuenta de Apple.',
      restoreError: 'No se pudo restaurar. Inténtalo de nuevo.',
      loadError: 'No se pudo cargar la oferta. Revisa tu conexión.',
      pricesError: 'El App Store no responde: de momento no hay precios. Inténtalo de nuevo.',
      noOffers: 'Los planes no están disponibles por ahora. Inténtalo más tarde.',
      unavailable: 'Por ahora, la suscripción se contrata en iPhone, desde la app.',
      simulated: 'Modo dev: compra simulada, no se cobra nada.',
    },
    member: {
      title: 'Tienes Minimoa+',
      fallback: 'Tu suscripción está activa.',
      manage: 'Gestionar mi suscripción',
    },
    links: { terms: 'Condiciones', privacy: 'Privacidad', plusTerms: 'Condiciones de Minimoa+' },
  },
  pt: {
    nuit: {
      headline: 'Veja mais longe',
      perks: {
        people_around: ['Veja quem está por perto', 'O mapa dos minimoas compatíveis'],
        wider_radius: ['Até 20 km', 'Em vez de 10'],
        change_city: ['Mude de cidade', 'Procure onde você vai morar'],
      } as Record<'people_around' | 'wider_radius' | 'change_city', readonly [string, string]>,
      tile: { year: '1 ano', month: '1 mês', week: '1 semana' },
      trialLine: (n: number) => `${n} dias grátis`,
      noTrial: 'sem teste',
      renewal: {
        year: (p: string) => `${p} por ano`,
        month: (p: string) => `${p} por mês`,
        week: (p: string) => `${p} por semana`,
      },
      then: (renewal: string) => `Depois ${renewal}`,
      renewalRest: '. Renovação automática, cancele quando quiser nos ajustes da App Store.',
      renewalRestToday: ', cobrado hoje. Renovação automática, cancele quando quiser nos ajustes da App Store.',
      tryFor: (n: number) => `Testar ${n} dias`,
      headlineCount: (n: number, from: number, to: number) => `${n} ${plural(n, { one: 'minimoa compatível', other: 'minimoas compatíveis' })} entre ${from} e ${to} km`,
      lockA11y: 'Minimoa+',
      timelineLabel: 'O teu teste',
      today: 'Hoje',
      todayWhat: 'Tudo aberto, grátis',
      remindWhat: (pet: string) => `${pet} avisa-te`,
      planName: (tile: string) => `Minimoa+ · ${tile}`,
      paidToday: 'Pago hoje',
      perMonth: (p: string) => `ou seja ${p} por mês`,
      more: 'Ver outros planos',
      freeThen: (n: number, renewal: string) => `Grátis ${n} ${plural(n, { one: 'dia', other: 'dias' })}, depois ${renewal}`,
      open: {
        title: 'Está aberto',
        text: (pet: string, km: number) => `${pet} procura agora até ${km} km. O mapa é teu e podes mudar de cidade.`,
        until: (end: string) => `Grátis até ${end}.`,
        remind: (pet: string, day: string) => `${pet} avisa-te no dia ${day}.`,
        cta: 'Ver quem está por perto',
        petA11y: (pet: string) => `${pet}, encantado`,
      },
    },
    plans: {
      title: 'MINIMOA+',
      subscribe: 'Assinar',
      restore: 'Restaurar',
      offerA11y: (name: string, price: string, line: string, badge: string | null) => [name, price, line, badge].filter(Boolean).join(', '),
    },
    offersLabel: 'Escolha sua assinatura',
    cta: {
      retry: 'Tentar de novo',
    },
    status: {
      pending:
        'Compra aguardando aprovação (controle parental ou pagamento a confirmar). O Minimoa+ vai ser liberado sozinho.',
      welcome: (pet: string) => `Boas-vindas ao Minimoa+. ${pet} já tirou os itens premium do armário.`,
      failed: 'A compra não foi concluída. Nada foi cobrado. Tente de novo daqui a pouco.',
      activation:
        'Sua compra foi feita na Apple, mas não conseguimos ativá-la. Toque em “Restaurar compras” daqui a pouco.',
      restored: 'Compras restauradas: o Minimoa+ está liberado.',
      restoreNone: 'Nenhuma assinatura para restaurar nesta conta Apple.',
      restoreError: 'Não foi possível restaurar. Tente de novo.',
      loadError: 'Não foi possível carregar a oferta. Verifique sua conexão.',
      pricesError: 'A App Store não está respondendo: sem preços por enquanto. Tente de novo.',
      noOffers: 'Os planos não estão disponíveis no momento. Tente mais tarde.',
      unavailable: 'Por enquanto, a assinatura é feita no iPhone, pelo app.',
      simulated: 'Modo dev: compra simulada, nada é cobrado.',
    },
    member: {
      title: 'Você tem Minimoa+',
      fallback: 'Sua assinatura está ativa.',
      manage: 'Gerenciar minha assinatura',
    },
    links: { terms: 'Termos', privacy: 'Privacidade', plusTerms: 'Termos do Minimoa+' },
  },
  nl: {
    nuit: {
      headline: 'Kijk verder',
      perks: {
        people_around: ['Zie wie er in de buurt is', 'De kaart met passende minimoas'],
        wider_radius: ['Tot 20 km', 'In plaats van 10'],
        change_city: ['Wissel van stad', 'Zoek waar je gaat wonen'],
      } as Record<'people_around' | 'wider_radius' | 'change_city', readonly [string, string]>,
      tile: { year: '1 jaar', month: '1 maand', week: '1 week' },
      trialLine: (n: number) => `${n} dagen gratis`,
      noTrial: 'zonder proefperiode',
      renewal: {
        year: (p: string) => `${p} per jaar`,
        month: (p: string) => `${p} per maand`,
        week: (p: string) => `${p} per week`,
      },
      then: (renewal: string) => `Daarna ${renewal}`,
      renewalRest: '. Wordt automatisch verlengd, altijd opzegbaar in je App Store-instellingen.',
      renewalRestToday: ', vandaag betaald. Wordt automatisch verlengd, altijd opzegbaar in je App Store-instellingen.',
      tryFor: (n: number) => `${n} dagen proberen`,
      headlineCount: (n: number, from: number, to: number) => `${n} ${plural(n, { one: 'passende minimoa', other: 'passende minimoas' })} tussen ${from} en ${to} km`,
      lockA11y: 'Minimoa+',
      timelineLabel: 'Je proefperiode',
      today: 'Vandaag',
      todayWhat: 'Alles open, gratis',
      remindWhat: (pet: string) => `${pet} waarschuwt je`,
      planName: (tile: string) => `Minimoa+ · ${tile}`,
      paidToday: 'Vandaag betaald',
      perMonth: (p: string) => `dus ${p} per maand`,
      more: 'Andere abonnementen',
      freeThen: (n: number, renewal: string) => `${n} ${plural(n, { one: 'dag', other: 'dagen' })} gratis, daarna ${renewal}`,
      open: {
        title: 'Het is open',
        text: (pet: string, km: number) => `${pet} zoekt nu tot ${km} km. De kaart is van jou, en je kunt van stad wisselen.`,
        until: (end: string) => `Gratis tot ${end}.`,
        remind: (pet: string, day: string) => `${pet} waarschuwt je op de ${day}e.`,
        cta: 'Kijk wie er in de buurt is',
        petA11y: (pet: string) => `${pet}, blij`,
      },
    },
    plans: {
      title: 'MINIMOA+',
      subscribe: 'Abonneren',
      restore: 'Herstellen',
      offerA11y: (name: string, price: string, line: string, badge: string | null) => [name, price, line, badge].filter(Boolean).join(', '),
    },
    offersLabel: 'Kies je abonnement',
    cta: {
      retry: 'Opnieuw proberen',
    },
    status: {
      pending:
        'Aankoop wacht op goedkeuring (ouderlijk toezicht of betaling nog te bevestigen). Minimoa+ gaat vanzelf open.',
      welcome: (pet: string) => `Welkom bij Minimoa+. ${pet} heeft de premium items al tevoorschijn gehaald.`,
      failed: 'De aankoop is niet gelukt. Er is niets in rekening gebracht. Probeer het zo opnieuw.',
      activation:
        'Je aankoop is bij Apple gelukt, maar we konden hem niet activeren. Tik zo op “Aankopen herstellen”.',
      restored: 'Aankopen hersteld: Minimoa+ staat open.',
      restoreNone: 'Geen abonnement om te herstellen op dit Apple-account.',
      restoreError: 'Herstellen is niet gelukt. Probeer het opnieuw.',
      loadError: 'Het aanbod kon niet worden geladen. Controleer je verbinding.',
      pricesError: 'De App Store reageert niet: nog geen prijzen. Probeer het opnieuw.',
      noOffers: 'De abonnementen zijn nu niet beschikbaar. Probeer het later opnieuw.',
      unavailable: 'Abonneren kan voorlopig alleen op iPhone, in de app.',
      simulated: 'Dev-modus: gesimuleerde aankoop, er wordt niets in rekening gebracht.',
    },
    member: {
      title: 'Je hebt Minimoa+',
      fallback: 'Je abonnement is actief.',
      manage: 'Mijn abonnement beheren',
    },
    links: { terms: 'Voorwaarden', privacy: 'Privacy', plusTerms: 'Voorwaarden Minimoa+' },
  },
});
