/**
 * Fin de séance, un seul écran (V7-FinSeance) : « Séance faite » et la série en haut ; « Ta personne du jour »
 * (`SeanceResult.people`, « Faire signe ») en premier ; puis ce que le minimoa a trouvé
 * pour ce soir (`SeanceResult`) : mon plan confirmé (« Ce soir, tu sors » → le chat), le plan qu'il tend (« Ce soir, pour
 * toi », sa phrase, « J’en suis » en une touche), ou rien (« Rien ce soir, pour l’instant », « Poser le premier plan »).
 * Ce qu'il a retenu de tes réponses parle dans sa bulle. Aucune vente, aucun palier fêté.
 */
import { Banner, Button, NoticePanel, PlanFloatCard, ScreenTemplate, SeanceBar, SeanceEndHead, Stack, announce } from '@blowy/ui';
import { router, useLocalSearchParams } from 'expo-router';

import { ScreenMotion } from '@/core';
import { PeopleOfDay } from '@/features/encounters/blocks';
import { errorText } from '@/features/links';
import { usePet } from '@/features/pet';
import { cardFaces, planInfo, useJoinPlan } from '@/features/plans';
import { useDailySeance, useSeanceResults } from '@/features/seance';
import { chemin } from '@/locales/chemin';
import { plans as t } from '@/locales/plans';

export default function Fin() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  const result = useSeanceResults((s) => (day ? s.results[day] : undefined));
  const seance = useDailySeance().data;
  const pet = usePet().data?.pet;
  const join = useJoinPlan();
  const home = () => router.dismissTo('/(tabs)/pet');
  const streak = seance?.streak?.current ?? 0;
  const header = <SeanceBar step={5} total={5} onClose={home} closeLabel={t.fin.close} accessibilityLabel={chemin.fin.doneLine(streak)} done={chemin.fin.doneLine(streak)} />;
  const species = pet?.species ?? 'nino';

  if (!result) {
    // Résultat perdu (app relancée) : la séance est enregistrée côté serveur ; le Quartier montre la suite.
    return (
      <ScreenMotion>
        <ScreenTemplate header={header}>
          <NoticePanel
            pet={pet ? { species: pet.species, outfit: pet.outfit } : { species }}
            petSize={96}
            title={t.fin.recorded}
            text={t.fin.missing}
            actionLabel={t.fin.toQuartier}
            onAction={() => router.replace('/(tabs)/quartier')}
          />
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const open = (id: string) => router.replace({ pathname: '/plan/[id]', params: { id } });
  const mine = result.mine;
  // « Ta personne du jour » en premier, avant le plan de ce soir (cœur 1:1) ; vide : la raison de l'API.
  const people = result.people ? <PeopleOfDay people={result.people} empty={result.peopleEmpty} /> : null;
  const tonight = result.tonight;
  const head = (title: string, objet: 'etoile' | 'nuage' | 'cotillon', line: string | null, bubble: string | null) => (
    <SeanceEndHead title={title.toUpperCase()} objet={objet} line={line} species={species} outfit={pet?.outfit ?? null} bubble={bubble} name={pet?.name} focusTitle />
  );

  if (mine) {
    return (
      <ScreenMotion>
        <ScreenTemplate
          header={header}
          footer={
            mine.status === 'confirmed' ? (
              <Button label={t.fin.openChat} block onPress={() => router.replace({ pathname: '/plan/[id]/chat', params: { id: mine.id } })} />
            ) : (
              <Button label={t.fin.seePlan} block onPress={() => open(mine.id)} />
            )
          }
        >
          <Stack gap={12}>
            {head(t.fin.youGo, 'cotillon', null, result.learned)}
            {people}
            <PlanFloatCard title={mine.title} info={planInfo(mine)} seats={cardFaces(mine)} seatsA11y={t.seatsA11y(mine.seatsTaken, mine.capacity)} onOpen={() => open(mine.id)} openA11y={t.quartier.openPlan(mine.title)} />
          </Stack>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  if (tonight) {
    const p = tonight.plan;
    return (
      <ScreenMotion>
        <ScreenTemplate
          header={header}
          footer={
            <Stack gap={4}>
              <Button
                label={t.fin.join}
                block
                loading={join.isPending}
                onPress={() =>
                  join.mutate(p.id, {
                    onSuccess: (d) => {
                      announce(t.plan.joinedA11y(d.title));
                      open(d.id);
                    },
                  })
                }
              />
              {join.isError ? <Banner tone="error" text={errorText(join.error, t.plan.error, t.plan.errors)} onClose={() => join.reset()} /> : null}
              {tonight.others > 0 ? <Button label={t.fin.others(tonight.others)} variant="link" onPress={() => router.replace('/(tabs)/quartier')} /> : null}
            </Stack>
          }
        >
          <Stack gap={12}>
            {head(t.fin.forYou, 'etoile', result.todayIn?.line ?? null, tonight.why ?? result.learned)}
            {people}
            <PlanFloatCard title={p.title} info={planInfo(p)} seats={cardFaces(p)} seatsA11y={t.seatsA11y(p.seatsTaken, p.capacity)} onOpen={() => open(p.id)} openA11y={t.quartier.openPlan(p.title)} />
          </Stack>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  return (
    <ScreenMotion>
      <ScreenTemplate header={header} footer={<Button label={t.fin.poseFirst} block onPress={() => router.replace('/plan/poser')} />}>
        <Stack gap={12}>
          {head(t.fin.nothing, 'nuage', result.todayIn?.line ?? t.fin.nothingLine(pet?.name ?? ''), result.learned)}
          {people}
        </Stack>
      </ScreenTemplate>
    </ScreenMotion>
  );
}
