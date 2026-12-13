/**
 * Le test de vision (W-A3), à l'inscription et quand on le repasse : les 12 situations de l'API, une par écran, et la
 * carte « Ta vision se précise » (netteté et cinq mini-jauges) qui bouge à chaque réponse. Les valeurs sont les vraies
 * confiances du calcul de la vision : à l'inscription, le test est la seule source (le calcul du domaine, le même que
 * celui du serveur, sur ces réponses) ; quand on le repasse, l'aperçu du serveur (`POST /v1/vision/test/preview`), qui
 * garde les autres observations.
 */
import type { AxisConfidences, VisionAnswer } from '@blowy/contract';
import { type Species, VISION_AXES, VISION_TEST, axisConfidences, testSignals, visionProfile, visionSharpness, type VisionAxis } from '@blowy/domain';
import { QuestionTemplate, VisionSharpnessCard } from '@blowy/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';

import { useApi } from '@/core';
import { etoiles } from '@/locales/etoiles';
import { onboarding } from '@/locales/onboarding';
import { visionTest as vt } from '@/locales/vision-test';

import { SEGMENTS, segmentsAt, useVisionTest } from './index';

type Pick = 0 | 1;
const s = etoiles.sharp;

/** Confiances du test seul (inscription : aucune autre observation). */
export function localConfidences(answers: readonly VisionAnswer[], now = new Date()): AxisConfidences {
  return axisConfidences(visionProfile(testSignals(answers, now.toISOString()), now));
}

/** Axes touchés par une réponse (W-A3 : leur libellé passe en jaune). */
export function axesOf(answer: VisionAnswer | undefined): VisionAxis[] {
  if (!answer) return [];
  const q = VISION_TEST.find((x) => x.id === answer.questionId);
  const effect = q?.choices[answer.choice] ?? {};
  return VISION_AXES.filter((a) => (effect as Partial<Record<VisionAxis, number>>)[a] !== undefined);
}

function usePreview(answers: readonly VisionAnswer[], enabled: boolean) {
  const api = useApi();
  return useQuery({
    queryKey: ['vision', 'preview', answers.map((a) => `${a.questionId}:${a.choice}`).join(',')],
    queryFn: () => api.vision.previewTest([...answers]),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export interface VisionTestFlowProps {
  mode: 'onboarding' | 'retake';
  species: Species;
  petName: string;
  /** Réponses de départ (brouillon de l'inscription) et chaque changement. */
  initial?: readonly VisionAnswer[];
  onChange?: (answers: VisionAnswer[]) => void;
  onClose: () => void;
  /** Les 12 réponses données. */
  onFinish: (answers: VisionAnswer[], after: AxisConfidences) => void;
  busy?: boolean;
  error?: string | null;
}

export function VisionTestFlow({ mode, species, petName, initial = [], onChange, onClose, onFinish, busy, error }: VisionTestFlowProps) {
  const test = useVisionTest();
  const questions = test.data?.questions ?? [];
  const [answers, setAnswers] = useState<VisionAnswer[]>([...initial]);
  const firstOpen = questions.findIndex((q) => !initial.some((a) => a.questionId === q.id));
  const [index, setIndex] = useState(Math.max(0, firstOpen === -1 ? 0 : firstOpen));
  const [selected, setSelected] = useState<Pick | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const preview = usePreview(answers, mode === 'retake');
  const local = useMemo(() => localConfidences(answers), [answers]);
  const conf: AxisConfidences = mode === 'retake' ? (preview.data?.after ?? local) : local;
  const last = answers[answers.length - 1];
  const active = new Set(axesOf(last));

  const total = questions.length || VISION_TEST.length;
  const i = Math.min(index, total - 1);
  const q = questions[i];

  const choose = (key: string) => {
    if (selected !== null || !q || busy) return;
    const p: Pick = key === '1' ? 1 : 0;
    setSelected(p);
    const next = [...answers.filter((a) => a.questionId !== q.id), { questionId: q.id, choice: p }];
    setAnswers(next);
    onChange?.(next);
    timer.current = setTimeout(() => {
      if (i + 1 < total) {
        setIndex(i + 1);
        setSelected(null);
      } else {
        onFinish(next, mode === 'retake' ? conf : localConfidences(next));
      }
    }, 650);
  };
  const back = () => {
    if (timer.current) clearTimeout(timer.current);
    setSelected(null);
    if (i === 0) onClose();
    else setIndex(i - 1);
  };
  const sharp = visionSharpness(conf);
  const done = segmentsAt('questions', i, total);
  return (
    <QuestionTemplate
      onBack={back}
      backLabel={i ? onboarding.vision.previous : vt.close}
      segments={{ done, total: SEGMENTS, label: onboarding.craft.segments(done, SEGMENTS) }}
      counter={vt.counter(i + 1, total)}
      species={species}
      heroLabel={petName}
      question={busy ? vt.saving : (q?.situation ?? '…')}
      questionKey={q?.id ?? 'chargement'}
      answers={(q?.choices ?? []).map((c, k) => ({ key: String(k), label: c }))}
      selected={selected === null ? null : String(selected)}
      onSelect={choose}
      disabled={busy}
      reactKey={answers.length}
      card={
        <VisionSharpnessCard
          title={s.title}
          sharpPrefix={s.prefix}
          sharpSuffix={s.suffix}
          sharpness={sharp}
          axes={VISION_AXES.map((a) => ({ key: a, label: s.axes[a], value: conf[a], active: active.has(a) }))}
          accessibilityLabel={s.a11y(sharp)}
        />
      }
      note={error ?? onboarding.questions.note}
    />
  );
}
