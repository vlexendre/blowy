/**
 * Inscription qui implique : l'œuf (W-A2), la naissance et le nom (W-A2b), la preuve (W-A7p), l'offre de fin
 * d'inscription (W-A9) et « Voir plus loin » de W-A8b. Les nombres arrivent du serveur ; ici, seulement les phrases.
 */
import { messages, plural } from './runtime';

export const naissance = messages({
  fr: {
    egg: {
      title: 'Un œuf t’attend',
      text: 'Touche-le pour le réveiller.',
      colorTitle: 'Sa couleur',
      colors: { nino: 'Vert', suzie: 'Rose', gaston: 'Orange', pia: 'Violet' },
      note: 'Il grandit avec toi. Tu pourras l’habiller.',
      a11y: 'Réveiller ton minimoa',
      states: ['Il dort dans son œuf.', 'Il bouge.', 'Il se fêle.', 'Il éclot.'] as [string, string, string, string],
      dots: (n: number) => `${n} sur 3 touchers pour le faire naître`,
      wake: 'Le réveiller',
    },
    birth: {
      title: 'Il est là.',
      text: 'Il te regarde. Comment tu l’appelles ?',
      nameLabel: 'Son petit nom',
      random: 'Au hasard',
      randomA11y: 'Choisir un nom au hasard',
      cta: (name: string) => `C’est ${name}`,
      petA11y: (name: string) => `${name} sort de son œuf`,
    },
    proof: {
      title: (n: number) => plural(n, { one: 'personne veut la même vie que toi', other: 'personnes veulent la même vie que toi' }),
      a11y: (n: number) => `${n} ${plural(n, { one: 'personne veut la même vie que toi', other: 'personnes veulent la même vie que toi' })}`,
      text: (pet: string, km: number) => `Dans tes ${km} km. ${pet} t’en présente une tout de suite.`,
      cta: 'Voir qui',
    },
    offer: {
      kicker: 'Ton bonjour est parti.',
      headline: (n: number, from: number, to: number) =>
        `${n} ${plural(n, { one: 'autre minimoa compatible', other: 'autres minimoas compatibles' })} entre ${from} et ${to} km`,
      continue: 'Continuer sans Minimoa+',
    },
    detail: { retake: 'Refaire le test' },
    further: {
      line: (n: number, from: number, to: number) => `${n} ${plural(n, { one: 'minimoa compatible', other: 'minimoas compatibles' })} entre ${from} et ${to} km`,
      cta: 'Voir plus loin',
    },
  },
  en: {
    egg: {
      title: 'An egg is waiting for you',
      text: 'Tap it to wake it up.',
      colorTitle: 'Its color',
      colors: { nino: 'Green', suzie: 'Pink', gaston: 'Orange', pia: 'Purple' },
      note: 'It grows with you. You’ll be able to dress it.',
      a11y: 'Wake up your minimoa',
      states: ['It’s asleep in its egg.', 'It’s moving.', 'It’s cracking.', 'It’s hatching.'] as [string, string, string, string],
      dots: (n: number) => `${n} of 3 taps to hatch it`,
      wake: 'Wake it up',
    },
    birth: {
      title: 'It’s here.',
      text: 'It’s looking at you. What do you call it?',
      nameLabel: 'Its nickname',
      random: 'Random',
      randomA11y: 'Pick a random name',
      cta: (name: string) => `It’s ${name}`,
      petA11y: (name: string) => `${name} comes out of its egg`,
    },
    proof: {
      title: (n: number) => plural(n, { one: 'person wants the same life as you', other: 'people want the same life as you' }),
      a11y: (n: number) => `${n} ${plural(n, { one: 'person wants the same life as you', other: 'people want the same life as you' })}`,
      text: (pet: string, km: number) => `Within ${km} km. ${pet} introduces you to one right now.`,
      cta: 'See who',
    },
    offer: {
      kicker: 'Your hello is on its way.',
      headline: (n: number, from: number, to: number) => `${n} more compatible ${plural(n, { one: 'minimoa', other: 'minimoas' })} between ${from} and ${to} km`,
      continue: 'Continue without Minimoa+',
    },
    detail: { retake: 'Take the test again' },
    further: {
      line: (n: number, from: number, to: number) => `${n} compatible ${plural(n, { one: 'minimoa', other: 'minimoas' })} between ${from} and ${to} km`,
      cta: 'See further',
    },
  },
  es: {
    egg: {
      title: 'Un huevo te espera',
      text: 'Tócalo para despertarlo.',
      colorTitle: 'Su color',
      colors: { nino: 'Verde', suzie: 'Rosa', gaston: 'Naranja', pia: 'Violeta' },
      note: 'Crece contigo. Podrás vestirlo.',
      a11y: 'Despertar a tu minimoa',
      states: ['Duerme en su huevo.', 'Se mueve.', 'Se agrieta.', 'Está naciendo.'] as [string, string, string, string],
      dots: (n: number) => `${n} de 3 toques para que nazca`,
      wake: 'Despertarlo',
    },
    birth: {
      title: 'Ya está aquí.',
      text: 'Te mira. ¿Cómo lo llamas?',
      nameLabel: 'Su apodo',
      random: 'Al azar',
      randomA11y: 'Elegir un nombre al azar',
      cta: (name: string) => `Es ${name}`,
      petA11y: (name: string) => `${name} sale de su huevo`,
    },
    proof: {
      title: (n: number) => plural(n, { one: 'persona quiere la misma vida que tú', other: 'personas quieren la misma vida que tú' }),
      a11y: (n: number) => `${n} ${plural(n, { one: 'persona quiere la misma vida que tú', other: 'personas quieren la misma vida que tú' })}`,
      text: (pet: string, km: number) => `En tus ${km} km. ${pet} te presenta a una ahora mismo.`,
      cta: 'Ver quién',
    },
    offer: {
      kicker: 'Tu saludo ya salió.',
      headline: (n: number, from: number, to: number) => `${n} ${plural(n, { one: 'minimoa compatible más', other: 'minimoas compatibles más' })} entre ${from} y ${to} km`,
      continue: 'Continuar sin Minimoa+',
    },
    detail: { retake: 'Repetir el test' },
    further: {
      line: (n: number, from: number, to: number) => `${n} ${plural(n, { one: 'minimoa compatible', other: 'minimoas compatibles' })} entre ${from} y ${to} km`,
      cta: 'Ver más lejos',
    },
  },
  pt: {
    egg: {
      title: 'Um ovo espera por ti',
      text: 'Toca-lhe para o acordar.',
      colorTitle: 'A cor dele',
      colors: { nino: 'Verde', suzie: 'Rosa', gaston: 'Laranja', pia: 'Violeta' },
      note: 'Cresce contigo. Vais poder vesti-lo.',
      a11y: 'Acordar o teu minimoa',
      states: ['Dorme no ovo.', 'Está a mexer-se.', 'Está a rachar.', 'Está a nascer.'] as [string, string, string, string],
      dots: (n: number) => `${n} de 3 toques para nascer`,
      wake: 'Acordá-lo',
    },
    birth: {
      title: 'Já está cá.',
      text: 'Está a olhar para ti. Como lhe chamas?',
      nameLabel: 'A alcunha dele',
      random: 'Ao acaso',
      randomA11y: 'Escolher um nome ao acaso',
      cta: (name: string) => `É o ${name}`,
      petA11y: (name: string) => `${name} sai do ovo`,
    },
    proof: {
      title: (n: number) => plural(n, { one: 'pessoa quer a mesma vida que tu', other: 'pessoas querem a mesma vida que tu' }),
      a11y: (n: number) => `${n} ${plural(n, { one: 'pessoa quer a mesma vida que tu', other: 'pessoas querem a mesma vida que tu' })}`,
      text: (pet: string, km: number) => `Nos teus ${km} km. ${pet} apresenta-te uma já a seguir.`,
      cta: 'Ver quem',
    },
    offer: {
      kicker: 'O teu olá já foi.',
      headline: (n: number, from: number, to: number) => `Mais ${n} ${plural(n, { one: 'minimoa compatível', other: 'minimoas compatíveis' })} entre ${from} e ${to} km`,
      continue: 'Continuar sem Minimoa+',
    },
    detail: { retake: 'Refazer o teste' },
    further: {
      line: (n: number, from: number, to: number) => `${n} ${plural(n, { one: 'minimoa compatível', other: 'minimoas compatíveis' })} entre ${from} e ${to} km`,
      cta: 'Ver mais longe',
    },
  },
  nl: {
    egg: {
      title: 'Er wacht een ei op je',
      text: 'Raak het aan om het te wekken.',
      colorTitle: 'Zijn kleur',
      colors: { nino: 'Groen', suzie: 'Roze', gaston: 'Oranje', pia: 'Paars' },
      note: 'Hij groeit met je mee. Je kunt hem aankleden.',
      a11y: 'Je minimoa wekken',
      states: ['Hij slaapt in zijn ei.', 'Hij beweegt.', 'Hij barst.', 'Hij komt uit het ei.'] as [string, string, string, string],
      dots: (n: number) => `${n} van 3 tikken om hem uit te broeden`,
      wake: 'Hem wekken',
    },
    birth: {
      title: 'Hij is er.',
      text: 'Hij kijkt naar je. Hoe noem je hem?',
      nameLabel: 'Zijn bijnaam',
      random: 'Willekeurig',
      randomA11y: 'Kies een willekeurige naam',
      cta: (name: string) => `Het is ${name}`,
      petA11y: (name: string) => `${name} komt uit zijn ei`,
    },
    proof: {
      title: (n: number) => plural(n, { one: 'persoon wil hetzelfde leven als jij', other: 'mensen willen hetzelfde leven als jij' }),
      a11y: (n: number) => `${n} ${plural(n, { one: 'persoon wil hetzelfde leven als jij', other: 'mensen willen hetzelfde leven als jij' })}`,
      text: (pet: string, km: number) => `Binnen ${km} km. ${pet} stelt je er meteen een voor.`,
      cta: 'Wie dan?',
    },
    offer: {
      kicker: 'Je hallo is verstuurd.',
      headline: (n: number, from: number, to: number) => `Nog ${n} ${plural(n, { one: 'passende minimoa', other: 'passende minimoas' })} tussen ${from} en ${to} km`,
      continue: 'Verder zonder Minimoa+',
    },
    detail: { retake: 'De test opnieuw doen' },
    further: {
      line: (n: number, from: number, to: number) => `${n} ${plural(n, { one: 'passende minimoa', other: 'passende minimoas' })} tussen ${from} en ${to} km`,
      cta: 'Verder kijken',
    },
  },
});
