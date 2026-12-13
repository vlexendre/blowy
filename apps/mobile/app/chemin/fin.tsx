/**
 * Fin de séance, un seul écran (V7-FinSeance) : « Séance faite » et la série en haut ; « Ta personne du jour »
 * (`SeanceResult.people`) en premier, ou la raison de l'API quand il n'y a personne ; ce que le minimoa a retenu de tes
 * réponses parle dans sa bulle ; puis « Voir tes rencontres ». Aucune vente, aucun palier fêté.
 */
import { Button, NoticePanel, PresentCard, ScreenTemplate, SeanceBar, SeanceEndHead, Stack, Text } from '@blowy/ui';
import { router, useLocalSearchParams } from 'expo-router';

import { ScreenMotion } from '@/core';
import { usePet } from '@/features/pet';
import { useDailySeance, useSeanceResults, useSetAside, visiblePeople } from '@/features/seance';
import { useBlocks } from '@/features/safety';
import { chemin } from '@/locales/chemin';
import { autour } from '@/locales/autour';
import { plans as t } from '@/locales/plans';

export default function Fin() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  const stored = useSeanceResults((s) => (day ? s.results[day] : undefined));
  const seance = useDailySeance().data;
  // Relisible toute la journée (D11) : la fin de séance que l'API garde une fois la séance faite, sinon celle d'ici.
  const result = (seance?.state === 'done' && (!day || seance.day === day) ? seance.result : undefined) ?? stored;
  const pet = usePet().data?.pet;
  const setAside = useSetAside();
  const blocked = new Set((useBlocks().data ?? []).map((b) => b.userId));
  const home = () => router.dismissTo('/(tabs)/pet');
  const streak = seance?.streak?.current ?? 0;
  const header = <SeanceBar step={5} total={5} onClose={home} closeLabel={t.fin.close} accessibilityLabel={chemin.fin.doneLine(streak)} done={chemin.fin.doneLine(streak)} />;
  const species = pet?.species ?? 'nino';

  if (!result) {
    // Résultat perdu (app relancée) : la séance est enregistrée côté serveur ; les rencontres du jour montrent la suite.
    return (
      <ScreenMotion>
        <ScreenTemplate header={header}>
          <NoticePanel
            pet={pet ? { species: pet.species, outfit: pet.outfit } : { species }}
            petSize={96}
            title={autour.fin.recorded}
            text={autour.fin.missing}
            actionLabel={autour.fin.toRencontres}
            onAction={() => router.replace('/(tabs)/rencontres')}
          />
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  // « Ta personne du jour » en premier (cœur 1:1) ; vide : la raison de l'API.
  const ch = t.chaleur;
  const shownPeople = visiblePeople(result.people, result.day, setAside, blocked);
  const petName = pet?.name ?? '';
  const people = shownPeople.length ? (
    <Stack gap={10}>
      {shownPeople.map((p) => (
        <PresentCard
          key={p.suggestion.user.id}
          kicker={ch.presentKicker}
          title={ch.presentTitle(petName, p.suggestion.user.displayName)}
          line={p.together.points[0] ?? p.line}
          person={p.suggestion.user}
          onPress={() => router.push({ pathname: '/presente/[userId]', params: { userId: p.suggestion.user.id } })}
          accessibilityLabel={ch.presentA11y(petName, p.suggestion.user.displayName, p.together.points[0] ?? p.line)}
        />
      ))}
    </Stack>
  ) : !result.people?.length && result.peopleEmpty ? (
    <Stack gap={4}>
      <Text variant="bodyBold" size={18} accessibilityRole="header">
        {result.peopleEmpty.title}
      </Text>
      <Text size={15} muted>
        {result.peopleEmpty.text}
      </Text>
    </Stack>
  ) : null;

  return (
    <ScreenMotion>
      <ScreenTemplate
        wash={species}
        header={header}
        footer={
          shownPeople.length ? (
            <Button label={autour.fin.home} block variant="ghost" onPress={home} />
          ) : (
            <Button label={autour.fin.toRencontres} block onPress={() => router.replace('/(tabs)/rencontres')} />
          )
        }
      >
        <Stack gap={12}>
          {people}
          <SeanceEndHead title={autour.fin.title.toUpperCase()} objet="etoile" line={null} species={species} outfit={pet?.outfit ?? null} bubble={result.learned} name={pet?.name} focusTitle />
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
