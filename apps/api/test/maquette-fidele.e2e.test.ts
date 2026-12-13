/**
 * Ajouts du contrat pour les écrans au point près des maquettes W-* (lot 5) : l'âge dans Moi, « Vous deux » d'un lien
 * (compatibilité et son explication), les minimoas des membres d'un groupe. Tout par ajout, rien d'inventé.
 */
import type { ApiClient } from '@blowy/api-client';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type TestWorld, onboardBody, startWorld } from './helpers';

describe('maquette fidèle : données ajoutées', () => {
  let world: TestWorld;
  let alice: { id: string; api: ApiClient };
  let bob: { id: string; api: ApiClient };
  let carol: { id: string; api: ApiClient };

  beforeAll(async () => {
    world = await startWorld();
    alice = world.client();
    bob = world.client();
    carol = world.client();
    const me = await alice.api.me.onboard(onboardBody({ displayName: 'Alice', birthdate: '1996-03-14' }));
    await bob.api.me.onboard(onboardBody({ displayName: 'Bob', inviteCode: me.inviteCode, pet: { name: 'Gaston', species: 'gaston' } }));
    await carol.api.me.onboard(onboardBody({ displayName: 'Carol', inviteCode: me.inviteCode, pet: { name: 'Pia', species: 'pia' } }));
  });
  afterAll(() => world.close());

  it('Moi : l’âge du jour, jamais la date de naissance', async () => {
    const me = await alice.api.me.get();
    expect(me.age).toBe(30);
    expect(JSON.stringify(me)).not.toContain('1996-03-14');
  });

  it('le lien : « Vous deux » (compatibilité avec son explication), seulement dans le détail', async () => {
    const [listed] = await alice.api.links.list();
    expect(listed?.compatibility).toBeUndefined();
    const link = await alice.api.links.get(listed?.id ?? '');
    expect(link.compatibility).toBe(100);
    expect(link.explanation?.common).toHaveLength(3);
    expect(link.explanation?.explore.text).toEqual(expect.any(String));
  });

  it('groupes : les minimoas des membres (espèces seulement)', async () => {
    await alice.api.groups.create({ name: 'Les potes', kind: 'free', memberIds: [bob.id, carol.id] });
    const { groups } = await alice.api.groups.list();
    expect(groups[0]?.memberSpecies).toEqual(['nino']);
  });
});
