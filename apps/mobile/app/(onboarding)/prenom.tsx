/**
 * « Et toi ? » (W-A5) : le prénom et la date de naissance, sur un seul écran, en champs pilules. Le sexe n'est plus
 * demandé (« préfère ne pas dire » par défaut, modifiable dans Réglages › Qui tu es) ; « Tu parles » prend la langue de
 * l'app. Moins de 18 ans : on s'arrête là, le brouillon est vidé, rien n'est créé (V6-TropJeune). Un code reçu par
 * un lien (invitation, quiz du site, créateur) suit toujours l'inscription, sans champ à l'écran.
 */
import { ageOn, dayOf, MIN_AGE, type Species } from '@blowy/domain';
import { AgeGate, color, PillField, ScreenTemplate, StepTemplate, Text } from '@blowy/ui';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { ScreenMotion } from '@/core';
import { useCodeLookup } from '@/features/growth';
import {
  adoptQuizResult,
  birthDigitsToIso,
  formatBirthDigits,
  isoToBirthDigits,
  SEGMENTS,
  segmentsAt,
  useDraft,
  useDraftGate,
  useQuizResult,
  useStep,
} from '@/features/onboarding';
import { goBack, useSignOut } from '@/features/session';
import { common } from '@/locales/common';
import { onboarding } from '@/locales/onboarding';

const t = onboarding.toi;
const n = onboarding.naissance;
const names = common.speciesNames;
const isDefaultName = (name: string): boolean => !name.trim() || Object.values(names).some((v) => v === name.trim());

export default function Prenom() {
  const gate = useDraftGate();
  // Trop jeune : le brouillon vient d'être vidé, l'écran d'arrêt reste affiché (gardé ici, hors du brouillon).
  const [tooYoung, setTooYoung] = useState<{ name: string; species: Species } | null>(null);
  const signOut = useSignOut();
  if (tooYoung) {
    return (
      <ScreenMotion>
        <ScreenTemplate scroll={false} gutter={14}>
          <AgeGate
            species={tooYoung.species}
            title={n.tooYoungTitle}
            text={n.tooYoungText(tooYoung.name)}
            note={n.tooYoungNote}
            actionLabel={n.tooYoungAction}
            loading={signOut.isPending}
            onAction={() => signOut.mutate(undefined, { onSettled: () => router.replace('/(onboarding)/welcome') })}
          />
        </ScreenTemplate>
      </ScreenMotion>
    );
  }
  if (gate === 'missing') return <Redirect href="/" />;
  if (gate === 'loading') return null;
  return <PrenomStep onTooYoung={setTooYoung} />;
}

function PrenomStep({ onTooYoung }: { onTooYoung: (v: { name: string; species: Species }) => void }) {
  useStep('prenom');
  const species = useDraft((d) => d.species);
  const petName = useDraft((d) => d.petName);
  const name = useDraft((d) => d.displayName);
  const inviteCode = useDraft((d) => d.inviteCode);
  const set = useDraft((d) => d.set);
  const [digits, setDigits] = useState(() => isoToBirthDigits(useDraft.getState().birthdate, t.birthOrder));
  const [tried, setTried] = useState(false);
  // Revenu de la préparation : prénom refusé par le filtre (`?fix=1&reason=…`). La raison reste affichée tant que le
  // prénom n'a pas changé ; valider relance la création.
  const params = useLocalSearchParams<{ fix?: string; reason?: string }>();
  const fix = params.fix === '1';
  const [refusedName] = useState(() => useDraft.getState().displayName);
  const refusal = fix && params.reason && name === refusedName ? params.reason : null;
  // Code reçu par un lien : l'API dit ce qu'il est (invitation, créateur, quiz…) ; un code inconnu n'empêche rien.
  const lookup = useCodeLookup(inviteCode);
  const found = lookup.data ?? null;
  useEffect(() => {
    if (lookup.isSuccess) set({ codeKind: found?.kind ?? null });
  }, [lookup.isSuccess, found, set]);
  const quiz = useQuizResult(found?.kind === 'quiz' ? found.code : null);
  useEffect(() => {
    if (quiz.data) adoptQuizResult(quiz.data, (s) => names[s], isDefaultName);
  }, [quiz.data]);

  const iso = birthDigitsToIso(digits, t.birthOrder);
  const complete = digits.length === 8;
  const next = () => {
    setTried(true);
    if (!name.trim() || refusal || !iso) return;
    set({ displayName: name.trim() });
    if (ageOn(iso, dayOf(new Date())) < MIN_AGE) {
      // Moins de 18 ans : on s'arrête ici, sans rien envoyer ni garder.
      onTooYoung({ name: petName, species });
      useDraft.getState().reset();
      return;
    }
    useDraft.getState().set({ birthdate: iso });
    if (fix) router.replace('/(onboarding)/preparation');
    else router.push('/(onboarding)/localisation');
  };
  const error = refusal ?? (complete && !iso ? t.birthInvalid : tried && !complete ? t.birthInvalid : null);
  const done = segmentsAt('prenom');

  return (
    <ScreenMotion>
      <StepTemplate
        onBack={fix ? undefined : () => goBack('/(onboarding)/questions')}
        backLabel={common.back}
        segments={{ done, total: SEGMENTS, label: onboarding.craft.segments(done, SEGMENTS) }}
        title={t.title}
        text={t.text}
        bodyTop={226}
        primaryLabel={fix ? onboarding.preparation.fixCta : t.cta}
        primaryDisabled={!name.trim() || !complete || !!refusal}
        onPrimary={next}
        footnote={
          error ? (
            <Text size={13} center color={color.danger} accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null
        }
      >
        <View style={{ gap: 16 }}>
          <PillField
            label={t.firstName}
            value={name}
            onChangeText={(v) => set({ displayName: v })}
            maxLength={24}
            autoFocus
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
            returnKeyType="next"
          />
          <PillField
            label={t.birth}
            value={formatBirthDigits(digits)}
            onChangeText={(v) => {
              const d = v.replace(/\D/g, '').slice(0, 8);
              // Effacer une barre « / » efface le chiffre d'avant.
              setDigits(d === digits && v.length < formatBirthDigits(digits).length ? d.slice(0, -1) : d);
            }}
            placeholder={t.birthPlaceholder}
            keyboardType="number-pad"
            autoComplete="birthdate-full"
            textContentType="birthdate"
            returnKeyType="done"
            onSubmitEditing={next}
          />
        </View>
      </StepTemplate>
    </ScreenMotion>
  );
}
