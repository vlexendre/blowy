/**
 * Test de vision après l'inscription (comptes sans test : `Me.visionTestDone` faux, dont tous les comptes V6) ou pour
 * le repasser : les 12 situations de l'API, une par écran (W-A3 : le minimoa, la situation en capitales, deux
 * réponses en pilules), puis `api.vision.retakeTest` et « Ta vision » (W-A4), lue sur le serveur. Les réponses restent dans l'écran jusqu'à l'envoi : rien n'est gardé si on ferme avant la fin.
 */
import type { VisionAnswer, VisionProfileDto } from '@blowy/contract';
import type { Species } from '@blowy/domain';
import { EmptyState, QuestionTemplate, ScreenTemplate, VisionTemplate } from '@blowy/ui';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';

import { ScreenMotion } from '@/core';
import { useRetakeVisionTest } from '@/features/encounters';
import { useMe } from '@/features/me';
import { lowerFirst, SEGMENTS, segmentsAt, useVisionTest } from '@/features/onboarding';
import { goBack } from '@/features/session';
import { common } from '@/locales/common';
import { onboarding } from '@/locales/onboarding';
import { visionTest as vt } from '@/locales/vision-test';

const t = onboarding.vision;
type Pick = 0 | 1;

export default function VisionTestScreen() {
  const me = useMe();
  const test = useVisionTest();
  const retake = useRetakeVisionTest();
  const species = me.data?.pet.species ?? 'nino';
  const petName = me.data?.pet.name ?? common.speciesNames[species];
  const questions = test.data?.questions ?? [];
  const [answers, setAnswers] = useState<VisionAnswer[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Pick | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const close = () => goBack('/(tabs)/pet');

  if (retake.data) return <Result profile={retake.data} species={species} onDone={close} />;

  if (test.isError) {
    return (
      <ScreenMotion>
        <ScreenTemplate scroll={false}>
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <EmptyState peek species={species} mood="triste" title={t.loadErrorTitle} text={t.loadErrorText} actionLabel={common.retry} onAction={() => void test.refetch()} />
          </View>
        </ScreenTemplate>
      </ScreenMotion>
    );
  }

  const total = questions.length || 12;
  const i = Math.min(index, total - 1);
  const q = questions[i];
  const finished = answers.length >= total && questions.length > 0;

  const choose = (key: string) => {
    if (selected !== null || !q || retake.isPending) return;
    const p: Pick = key === '1' ? 1 : 0;
    setSelected(p);
    const next = [...answers.filter((a) => a.questionId !== q.id), { questionId: q.id, choice: p }];
    setAnswers(next);
    timer.current = setTimeout(() => {
      if (i + 1 < total) {
        setIndex(i + 1);
        setSelected(null);
      } else {
        retake.mutate(next);
      }
    }, 420);
  };

  const back = () => {
    if (timer.current) clearTimeout(timer.current);
    setSelected(null);
    retake.reset();
    if (i === 0) close();
    else setIndex(i - 1);
  };

  const done = segmentsAt('questions', i, total);
  return (
    <ScreenMotion>
      <QuestionTemplate
        onBack={back}
        backLabel={i ? t.previous : vt.close}
        segments={{ done, total: SEGMENTS, label: onboarding.craft.segments(done, SEGMENTS) }}
        counter={vt.counter(i + 1, total)}
        species={species}
        heroLabel={petName}
        question={retake.isPending ? vt.saving : (q?.situation ?? '…')}
        questionKey={q?.id ?? 'chargement'}
        answers={(q?.choices ?? []).map((c, k) => ({ key: String(k), label: c }))}
        selected={selected === null ? null : String(selected)}
        onSelect={choose}
        disabled={retake.isPending}
        note={retake.isError && finished ? vt.saveError : onboarding.questions.note}
      />
    </ScreenMotion>
  );
}

/** « Ta vision » (W-A4), telle que le serveur l'a enregistrée : un point par axe, jamais de chiffre. */
function Result({ profile, species, onDone }: { profile: VisionProfileDto; species: Species; onDone: () => void }) {
  const axes = profile.axes.map((a) => ({
    key: a.axis,
    name: a.name,
    low: a.lowLabel,
    high: a.highLabel,
    value: a.value,
    accessibilityLabel: a.value < -19 ? vt.dotA11y(a.name, lowerFirst(a.lowLabel)) : a.value > 19 ? vt.dotA11y(a.name, lowerFirst(a.highLabel)) : vt.between(a.name),
  }));
  return (
    <ScreenMotion>
      <VisionTemplate
        onBack={onDone}
        backLabel={vt.close}
        segments={{ done: 4, total: SEGMENTS, label: onboarding.craft.segments(4, SEGMENTS) }}
        species={species}
        title={vt.title}
        subtitle={vt.subtitle}
        axes={axes}
        primaryLabel={vt.itsMe}
        onPrimary={onDone}
      />
    </ScreenMotion>
  );
}
