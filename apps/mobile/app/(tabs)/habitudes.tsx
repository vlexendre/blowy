/**
 * Habitudes (W-B6), sous les onglets : « Ce que tu tiens nourrit Nino » / HABITUDES et la pastille de la série ; une
 * carte par habitude (objet de verre, nom, fréquence, « Valider » ou « Fait », les sept derniers jours) ; « la tenir
 * ensemble » en carte pointillée (« Proposer ») ; « Ajouter une habitude » en pilule contour. Toucher une habitude
 * ouvre son réglage. Le catalogue est dans la feuille « Ajouter une habitude » (la limite, 2 sans Minimoa+, 6 avec, y est dite telle quelle ;
 * une ligne verrouillée ouvre Minimoa+) ; le rythme et « arrêter » dans la feuille « Régler » de chaque habitude.
 */
import type { HabitDef } from '@blowy/contract';
import { entitlements } from '@blowy/domain';
import { color, kit } from '@blowy/tokens';
import {
  Appear,
  Banner,
  Button,
  Chip,
  CountChip,
  CtaButton,
  Glyph,
  HabitNightCard,
  ListRow,
  ListTemplate,
  SheetTemplate,
  Skeleton,
  staggerDelay,
  Text,
  titleText,
  TogetherNightCard,
  Typo,
  Verre,
} from '@blowy/ui';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { ScreenMotion } from '@/core';
import { habitVerre, useAddHabit, useHabitCatalogue, useHabits, useMarkHabitDone, useRemoveHabit, useUpdateHabit, useVision } from '@/features/habits';
import { errorText } from '@/features/links';
import { useMe } from '@/features/me';
import { usePet } from '@/features/pet';
import { openPlus } from '@/features/plus';
import { useDailySeance } from '@/features/seance';
import { useProposeTogether, useTogether, useWithdrawTogether } from '@/features/groups';
import { accueil } from '@/locales/accueil';
import { groupes, groupesShared } from '@/locales/groupes';
import { habitudes } from '@/locales/habitudes';

const t = habitudes.habits;

export default function HabitsScreen() {
  const router = useRouter();
  const habits = useHabits();
  const catalogue = useHabitCatalogue();
  const vision = useVision();
  const seance = useDailySeance();
  const pet = usePet();
  const me = useMe();
  const add = useAddHabit();
  const update = useUpdateHabit();
  const remove = useRemoveHabit();
  const done = useMarkHabitDone();
  const [adding, setAdding] = useState<HabitDef | null>(null);
  const [rhythm, setRhythm] = useState<HabitDef['rhythm']>('daily');
  /** Catalogue ouvert (feuille « Ajouter une habitude »). */
  const [picking, setPicking] = useState(false);
  /** Feuille « Régler » d'une habitude : son rythme, puis « arrêter » (confirmation dans la même feuille). */
  const [editing, setEditing] = useState<{ ref: string; label: string } | null>(null);
  const [confirmStop, setConfirmStop] = useState(false);
  // « La tenir ensemble » (spéc. §26) : un nombre par habitude ; rien si « Montrer mes habitudes » est coupé.
  const together = useTogether(habits.data?.shared !== false);
  const propose = useProposeTogether();
  const withdraw = useWithdrawTogether();
  /** Groupes « ensemble » démarrés pendant cette visite (habitude → groupe). */
  const [started, setStarted] = useState<Record<string, string>>({});

  const h = habits.data;
  const cat = catalogue.data;
  if (!h || !cat) {
    const failed = habits.isError || catalogue.isError;
    return (
      <ListTemplate kicker={t.kicker(pet.data?.pet.name ?? '')} title={titleText(t.title)}>
        {failed ? (
          <Banner tone="error" title={t.loadError} text="" actionLabel={t.retry} onAction={() => void Promise.all([habits.refetch(), catalogue.refetch()])} />
        ) : (
          <>
            <Skeleton height={124} radius="lg" />
            <Skeleton height={124} radius="lg" />
          </>
        )}
      </ListTemplate>
    );
  }

  const plus = me.data?.plus ?? false;
  const axisName = (axis: HabitDef['axis']): string => vision.data?.axes.find((a) => a.axis === axis)?.name ?? t.axis[axis];
  const followed = new Set(h.habits.map((x) => x.habitId));
  const available = cat.habits.filter((x) => !followed.has(x.id));
  const full = !h.canAdd;
  const name = pet.data?.pet.name ?? '';

  const startAdd = (def: HabitDef) => {
    if (full) {
      // Minimoa+ monte en feuille : on attend que le catalogue soit redescendu (iOS ne présente pas deux modales à la fois).
      setPicking(false);
      if (!plus) setTimeout(() => openPlus('habits_limit'), 320);
      return;
    }
    add.reset();
    setRhythm(def.rhythm);
    setPicking(false);
    setAdding(def);
  };
  const openEdit = (ref: string, label: string) => {
    update.reset();
    remove.reset();
    setConfirmStop(false);
    setEditing({ ref, label });
  };
  const edited = editing ? h.habits.find((x) => x.ref === editing.ref) : undefined;
  /** « Ajouter une habitude » : tant qu'il en reste à ajouter (complet sans Minimoa+ : les lignes ouvrent Minimoa+). */
  const canOpenCatalogue = available.length > 0 && !(full && plus);

  const streakDays = seance.data?.streak?.current ?? 0;
  return (
    <ScreenMotion>
      <ListTemplate
        kicker={t.kicker(name)}
        title={titleText(t.title)}
        right={streakDays >= 1 ? <CountChip icon="flamme" label={accueil.streakChip(streakDays)} accessibilityLabel={accueil.streakA11y(streakDays)} onPress={() => router.push('/pet/serie')} /> : null}
      >
        {h.habits.length === 0 ? (
          <Typo size={15} color={kit.texte2} style={{ marginHorizontal: 8 }}>
            {t.empty(name)}
          </Typo>
        ) : null}
        {h.habits.map((x, i) => {
          const askNow = x.today.askNow && !x.today.doneToday;
          const kept = (x.last7 ?? []).filter(Boolean).length;
          return (
            <Appear key={x.ref} once={`habits:${x.ref}`} delay={staggerDelay(i)}>
              <HabitNightCard
                icon={habitVerre(x.habitId)}
                title={x.label}
                subtitle={x.rhythmLabel}
                action={(x.today.due || askNow) && !x.today.doneToday ? { label: t.validate, onPress: () => done.mutate(x.ref), loading: done.isPending } : null}
                doneLabel={x.today.doneToday ? t.doneChip : null}
                last7={x.last7 ?? null}
                last7Label={t.last7A11y(kept)}
                onOpen={() => openEdit(x.ref, x.label)}
                openLabel={t.openA11y(x.label)}
              />
            </Appear>
          );
        })}
        {(together.data?.suggestions ?? []).map((sug) => {
          const groupId = started[sug.habitId];
          const state = groupId ? 'started' : sug.proposed ? 'waiting' : 'idle';
          return (
            <Appear key={`together:${sug.habitId}`} once={`habits:together:${sug.habitId}`}>
              <TogetherNightCard
                icon="main"
                title={t.togetherTitle(sug.count, sug.label)}
                subtitle={state === 'started' ? groupes.together.started : state === 'waiting' ? groupes.together.waiting : t.togetherAsk}
                actionLabel={state === 'started' ? groupes.together.open : state === 'waiting' ? groupes.together.withdraw : t.proposeShort}
                loading={(propose.isPending && propose.variables === sug.habitId) || (withdraw.isPending && withdraw.variables === sug.habitId)}
                onAction={() => {
                  if (groupId) return router.push(`/groupe/${groupId}`);
                  if (sug.proposed) return withdraw.mutate(sug.habitId);
                  propose.mutate(sug.habitId, {
                    onSuccess: (r) => {
                      if (r.status === 'started' && r.groupId) setStarted((m) => ({ ...m, [sug.habitId]: r.groupId as string }));
                    },
                  });
                }}
              />
            </Appear>
          );
        })}
        {propose.isError || withdraw.isError ? (
          <Banner tone="error" text={errorText(propose.error ?? withdraw.error, groupes.together.error)} onClose={() => (propose.reset(), withdraw.reset())} closeLabel={t.retry} />
        ) : null}
        {canOpenCatalogue ? <CtaButton label={t.add} tone="outline" onPress={() => setPicking(true)} /> : null}
      </ListTemplate>

      {/* Le catalogue, puis l'habitude choisie : une seule feuille dont le contenu change. */}
      <SheetTemplate
        visible={picking || !!adding}
        onClose={() => {
          setPicking(false);
          setAdding(null);
        }}
        scroll={picking && !adding}
        title={adding ? t.addTitle(adding.label) : t.add}
        footer={
          adding ? (
            <Button
              label={t.addConfirm}
              loading={add.isPending}
              onPress={() => add.mutate({ habitId: adding.id, rhythm }, { onSuccess: () => setAdding(null) })}
            />
          ) : undefined
        }
      >
        {picking && !adding ? (
          <>
            <Text size={15} muted>
              {plus ? t.limitPlus(h.limit) : t.limitFree(entitlements(false).habits, entitlements(true).habits)}
            </Text>
            {/* Dit au moment de choisir (spéc. §25), sauf si « Montrer mes habitudes » est coupé. */}
            {h.shared !== false ? (
              <Text size={13} muted>
                {groupesShared.habitsVisibility}
              </Text>
            ) : null}
            {available.map((def, i) => {
              const locked = full && !plus;
              return (
                <ListRow
                  key={def.id}
                  title={def.label}
                  subtitle={def.social ? `${axisName(def.axis)} · ${t.social}` : axisName(def.axis)}
                  left={<Verre name={habitVerre(def.id)} size={40} />}
                  right={
                    locked ? (
                      <Chip label={t.locked} tone="violet" left={<Glyph name="lock" size={12} color={color.white} />} />
                    ) : full ? (
                      <Chip label={t.full} tone="glass" />
                    ) : (
                      <Glyph name="plus" size={22} color={color.accent} />
                    )
                  }
                  onPress={() => startAdd(def)}
                  disabled={full && plus}
                  accessibilityLabel={locked ? t.lockedA11y(def.label) : t.addA11y(def.label)}
                  divider={i < available.length - 1}
                />
              );
            })}
          </>
        ) : null}
        {adding ? (
          <>
            {cat.rhythms.map((r) => (
              <ListRow
                key={r.id}
                title={r.label}
                onPress={() => setRhythm(r.id)}
                right={rhythm === r.id ? <Glyph name="check" size={18} color={color.accent} /> : undefined}
                chevron={false}
                accessibilityLabel={r.label}
              />
            ))}
            {add.isError ? <Banner tone="error" text={errorText(add.error, t.error)} /> : null}
          </>
        ) : null}
      </SheetTemplate>

      <SheetTemplate
        visible={!!editing}
        onClose={() => setEditing(null)}
        title={editing ? (confirmStop ? t.removeTitle(editing.label) : editing.label) : undefined}
        footer={
          confirmStop ? (
            <>
              <Button
                label={t.removeConfirm}
                variant="danger"
                loading={remove.isPending}
                onPress={() => editing && remove.mutate(editing.ref, { onSuccess: () => setEditing(null) })}
              />
              <Button label={t.removeCancel} variant="ghost" onPress={() => setConfirmStop(false)} />
            </>
          ) : (
            <Button label={t.removeConfirm} variant="ghost" onPress={() => setConfirmStop(true)} />
          )
        }
      >
        {confirmStop ? (
          <Text size={17}>{t.removeText}</Text>
        ) : edited ? (
          <>
            <Text size={15} muted>
              {t.rhythm}
            </Text>
            {cat.rhythms.map((r) => (
              <ListRow
                key={r.id}
                title={r.label}
                onPress={() => r.id !== edited.rhythm && update.mutate({ ref: edited.ref, rhythm: r.id })}
                right={edited.rhythm === r.id ? <Glyph name="check" size={18} color={color.accent} /> : undefined}
                chevron={false}
                accessibilityLabel={edited.rhythm === r.id ? t.rhythmA11y(r.label) : r.label}
              />
            ))}
          </>
        ) : null}
        {update.isError ? <Banner tone="error" text={errorText(update.error, t.error)} /> : null}
        {remove.isError ? <Banner tone="error" text={errorText(remove.error, t.error)} /> : null}
      </SheetTemplate>
    </ScreenMotion>
  );
}

