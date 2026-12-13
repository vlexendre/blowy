import { describe, expect, it } from 'vitest';

import { appPathFromUrl, attributionFromUrl, needsAccount, pathFromPushUrl, routeIncomingUrl } from './url';

const ID = '0b0c3d7e-1111-4111-8111-111111111111';

describe('pathFromPushUrl', () => {
  it('lien profond de l’app', () => {
    expect(pathFromPushUrl(`blowy://link/${ID}`)).toBe(`/link/${ID}`);
    expect(pathFromPushUrl('blowy://pet/garde-robe')).toBe('/pet/garde-robe');
    // Notification « on t'a dit bonjour » : l'onglet Rencontres.
    expect(pathFromPushUrl('blowy:///rencontres')).toBe('/rencontres');
  });
  it('lien universel du site', () => {
    expect(pathFromPushUrl('https://minimoa.app/link/abc?tab=today')).toBe('/link/abc?tab=today');
    expect(pathFromPushUrl('https://blowy.app/link/abc')).toBe('/link/abc');
  });
  it('refuse le reste', () => {
    expect(pathFromPushUrl('javascript:alert(1)')).toBeNull();
    expect(pathFromPushUrl('blowy://link/<script>')).toBeNull();
    expect(pathFromPushUrl('https://evil.example/link/abc')).toBeNull();
    expect(pathFromPushUrl('otherapp://link/abc')).toBeNull();
  });
});

describe('écrans supprimés de l’app (ligue, trophées, rituels, plans, étapes de séance) : l’accueil, Moi ou Rencontres, sans erreur', () => {
  it('ligue et trophées (notification de ligue de l’API) ouvrent l’accueil', () => {
    expect(pathFromPushUrl('blowy://moi/ligue')).toBe('/pet');
    expect(pathFromPushUrl('minimoa://moi/trophees')).toBe('/pet');
    expect(pathFromPushUrl('https://minimoa.app/moi/ligue/')).toBe('/pet');
  });
  it('défi, évolution, bilans, souvenirs ouvrent l’accueil ; la preuve en photo, les habitudes ; le caractère, Moi', () => {
    for (const p of ['defi', 'evolution', 'souvenirs', 'bilans', 'bilan/abc', `bilan/${ID}`]) {
      expect(pathFromPushUrl(`blowy://pet/${p}`)).toBe('/pet');
    }
    expect(pathFromPushUrl('blowy://pet/preuve?ref=abc')).toBe('/pet/habitudes?ref=abc');
    expect(pathFromPushUrl('blowy://pet/caractere')).toBe('/moi');
  });
  it('habitudes et groupes sont de retour : un groupe, sa création, son lien d’invitation', () => {
    expect(pathFromPushUrl('blowy://pet/habitudes')).toBe('/pet/habitudes');
    expect(pathFromPushUrl(`blowy://groupe/${ID}`)).toBe(`/groupe/${ID}`);
    expect(pathFromPushUrl('blowy://groupe/nouveau')).toBe('/groupe/nouveau');
    expect(pathFromPushUrl('blowy://g/K7P2XQ9M')).toBe('/g/K7P2XQ9M');
    expect(pathFromPushUrl(`https://minimoa.app/g/${ID}`)).toBe(`/groupe/${ID}`);
  });
  it('anciennes étapes de séance : la fin de séance, ou l’accueil pour le parcours', () => {
    expect(pathFromPushUrl('blowy://chemin/bravo?id=abc')).toBe('/chemin/fin?id=abc');
    expect(pathFromPushUrl('blowy://chemin/palier')).toBe('/chemin/fin');
    expect(pathFromPushUrl('blowy://chemin/parcours')).toBe('/pet');
  });
  it('les niveaux d’un lien : l’onglet « Le lien »', () => {
    expect(pathFromPushUrl(`blowy://link/${ID}/niveaux`)).toBe(`/link/${ID}?tab=lien`);
    expect(pathFromPushUrl(`blowy://link/${ID}/niveaux?from=push`)).toBe(`/link/${ID}?tab=lien&from=push`);
  });
  it('Rencontres, la carte « Autour de toi » ; l’ancien onglet Quartier mène à Rencontres', () => {
    expect(pathFromPushUrl('blowy://carte')).toBe('/carte');
    expect(pathFromPushUrl('blowy://rencontres')).toBe('/rencontres');
    expect(pathFromPushUrl('blowy://quartier')).toBe('/rencontres');
    expect(pathFromPushUrl('blowy:///quartier')).toBe('/rencontres');
  });
  it('les écrans gardés restent tels quels', () => {
    expect(pathFromPushUrl('blowy://pet/serie')).toBe('/pet/serie');
    expect(pathFromPushUrl('blowy://pet/garde-robe')).toBe('/pet/garde-robe');
  });
});

describe('appPathFromUrl : adresses courtes, deux schémas, deux domaines', () => {
  const cases: [string, string][] = [
    ['i/abcd1234', '/i/ABCD1234'],
    ['m/k3Xy_9', '/m/k3Xy_9'],
    [`g/${ID}`, `/groupe/${ID}`],
    ['g/k7p2xq9m', '/g/K7P2XQ9M'],
    ['c/lea', '/'],
    ['mots', '/mots'],
    [`r/${ID}`, `/rencontre/${ID}`],
    [`l/${ID}`, `/link/${ID}`],
    ['plus', '/moi/blowy-plus'],
    ['defi', '/pet'],
    ['habitudes', '/pet/habitudes'],
    ['carte', '/carte'],
    ['rencontres', '/rencontres'],
    ['quartier', '/rencontres'],
    ['chemin', '/chemin/seance'],
  ];
  const prefixes = ['https://minimoa.app/', 'https://www.minimoa.app/', 'minimoa://', 'blowy://', 'minimoa:///'];
  for (const [short, path] of cases) {
    it(short, () => {
      for (const p of prefixes) expect(appPathFromUrl(`${p}${short}`)).toBe(path);
      expect(appPathFromUrl(`https://minimoa.app/${short}/`)).toBe(path);
    });
  }
  it('garde la requête, ignore l’ancre', () => {
    expect(appPathFromUrl('https://minimoa.app/plus?from=share#x')).toBe('/moi/blowy-plus?from=share');
    expect(appPathFromUrl('HTTPS://MINIMOA.APP/defi')).toBe('/pet');
  });
  it('les chemins internes passent tels quels', () => {
    expect(appPathFromUrl('minimoa://pet')).toBe('/pet');
    expect(appPathFromUrl('minimoa://auth-callback')).toBe('/auth-callback');
  });
});

describe('needsAccount', () => {
  it('écrans qui demandent un compte prêt', () => {
    for (const p of [`/rencontre/${ID}`, `/link/${ID}`, '/moi/blowy-plus', '/rencontres', '/carte', '/pet', '/chemin/fin', `/groupe/${ID}`, '/g/K7P2XQ9M']) {
      expect(needsAccount(p)).toBe(true);
    }
  });
  it('invitation, 3 mots, retour de connexion : non', () => {
    for (const p of ['/i/ABCD', '/m/abc', '/auth-callback?code=x', '/', '/welcome', '/personnes']) expect(needsAccount(p)).toBe(false);
  });
});

describe('routeIncomingUrl', () => {
  it('compte prêt, app ouverte : tout de suite', () => {
    expect(routeIncomingUrl(`https://minimoa.app/r/${ID}`, { initial: false, ready: true })).toEqual({ open: `/rencontre/${ID}`, park: null });
    expect(routeIncomingUrl(`https://minimoa.app/g/${ID}`, { initial: false, ready: true })).toEqual({ open: `/groupe/${ID}`, park: null });
  });
  it('démarrage à froid : par l’aiguillage, chemin gardé', () => {
    expect(routeIncomingUrl('https://minimoa.app/defi', { initial: true, ready: false })).toEqual({ open: '/', park: '/pet' });
  });
  it('inscription en cours : on reste sur place, chemin gardé', () => {
    expect(routeIncomingUrl('minimoa://carte', { initial: false, ready: false })).toEqual({ open: '', park: '/carte' });
    // Rappel du matin de Ton chemin : attend la fin du démarrage, puis l'accueil sur la séance.
    expect(routeIncomingUrl('blowy://chemin', { initial: true, ready: false })).toEqual({ open: '/', park: '/chemin/seance' });
  });
  it('invitation et 3 mots : l’écran gère la session lui-même', () => {
    expect(routeIncomingUrl('https://minimoa.app/i/abcd', { initial: true, ready: false })).toEqual({ open: '/i/ABCD', park: null });
    expect(routeIncomingUrl('blowy://m/xyz', { initial: false, ready: false })).toEqual({ open: '/m/xyz', park: null });
  });
  it('autres liens (retour de connexion) : intacts', () => {
    const url = 'minimoa://auth-callback?code=a.b~c';
    expect(routeIncomingUrl(url, { initial: false, ready: false })).toEqual({ open: url, park: null });
  });
});

describe('liens de croissance (docs/VIRALITE.md)', () => {
  it('lien d’un groupe : la page « rejoindre », gardée jusqu’à la fin de l’inscription ; la source reste lue', () => {
    expect(needsAccount('/mots')).toBe(true);
    expect(routeIncomingUrl('https://minimoa.app/g/k7p2xq9m', { initial: false, ready: true })).toEqual({ open: '/g/K7P2XQ9M', park: null });
    expect(routeIncomingUrl('https://minimoa.app/g/k7p2xq9m', { initial: true, ready: false })).toEqual({ open: '/', park: '/g/K7P2XQ9M' });
  });
  it('code d’un créateur : l’accueil', () => {
    expect(routeIncomingUrl('https://minimoa.app/c/lea', { initial: true, ready: false })).toEqual({ open: '/', park: null });
  });
  it('source d’arrivée lue dans le lien, jamais ailleurs', () => {
    expect(attributionFromUrl('https://minimoa.app/c/lea')).toEqual({ source: 'creator', ref: 'LEA' });
    expect(attributionFromUrl('https://minimoa.app/m/k3Xy_9?ref=nino10')).toEqual({ source: 'creator', ref: 'NINO10' });
    expect(attributionFromUrl('minimoa://m/k3Xy_9')).toEqual({ source: 'words', ref: 'k3Xy_9' });
    expect(attributionFromUrl('https://minimoa.app/g/k7p2xq9m')).toEqual({ source: 'group', ref: 'K7P2XQ9M' });
    expect(attributionFromUrl(`https://minimoa.app/g/${ID}`)).toBeNull();
    expect(attributionFromUrl('https://minimoa.app/i/abcd1234')).toEqual({ source: 'invite', ref: 'ABCD1234' });
    expect(attributionFromUrl('https://minimoa.app/defi')).toBeNull();
    expect(attributionFromUrl('https://evil.example/c/lea')).toBeNull();
  });
  it('quiz du site et quartier : repris par l’inscription, sans compte', () => {
    expect(attributionFromUrl('minimoa://quiz/qab23cd?ref=QXY45ZZ')).toEqual({ source: 'quiz', ref: 'QAB23CD' });
    expect(attributionFromUrl('minimoa://quartier/NAB23CDE')).toEqual({ source: 'quartier', ref: 'NAB23CDE' });
    expect(appPathFromUrl('minimoa://quiz/qab23cd')).toBe('/quiz/QAB23CD');
    expect(routeIncomingUrl('minimoa://quiz/QAB23CD', { initial: true, ready: false })).toEqual({ open: '/quiz/QAB23CD', park: null });
    expect(needsAccount('/quartier/NAB23CDE')).toBe(false);
  });
});

describe('plans (supprimés de l’app, décision du 13 déc. 2026) : liens et notifications déjà envoyés', () => {
  const id = '6f1c2a54-9d3b-4e1f-8a2b-3c4d5e6f7a8b';
  it('la fiche, le chat, le lendemain, poser un plan : Rencontres', () => {
    for (const p of [`plan/${id}`, `plan/${id}/chat`, `plan/${id}/lendemain`, 'plan/poser']) expect(pathFromPushUrl(`blowy://${p}`)).toBe('/rencontres');
  });
  it('un plan partagé (/p/<code>) : l’accueil, dans les schémas de production, de dev et sur le site', () => {
    for (const url of ['minimoa://p/Ab12Cd34', 'blowy://p/Ab12Cd34', 'minimoa-dev://p/Ab12Cd34', 'https://minimoa.app/p/Ab12Cd34']) {
      expect(appPathFromUrl(url)).toBe('/pet');
    }
  });
  it('souvenirs de plans et mois du quartier : Moi', () => {
    expect(pathFromPushUrl('blowy://moi/recap')).toBe('/moi');
    expect(pathFromPushUrl(`blowy://moi/souvenir/${id}`)).toBe('/moi');
  });
  it('plan mis en avant (plan_featured) : la séance du jour', () => {
    expect(pathFromPushUrl('blowy://chemin/seance')).toBe('/chemin/seance');
  });
});

describe('cœur 1:1 : rencontres et séance', () => {
  it('rencontres → Rencontres ; chemin → la séance, dans les schémas de production et de dev', () => {
    for (const scheme of ['blowy', 'minimoa', 'minimoa-dev']) {
      expect(appPathFromUrl(`${scheme}://rencontres`)).toBe('/rencontres');
      expect(appPathFromUrl(`${scheme}://chemin`)).toBe('/chemin/seance');
    }
  });
});
