/**
 * « Ta zone · 10 km » touchée (Rencontres, carte) : une feuille de réglages, pas une navigation. Deux réglages,
 * fermés sans Minimoa+ (cadenas, l'offre s'ouvre sur ce réglage) : changer de ville sans bouger, voir jusqu'à 20 km.
 * Avec Minimoa+, « Changer de ville » ouvre le choix des villes dans la même feuille. En bas : la carte en détail.
 */
import { Banner, Button, ChoiceGrid, SettingsSection, SheetTemplate, Text, titleText, Verre } from '@blowy/ui';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { openPlus } from '@/features/plus';
import { carte as t } from '@/locales/rencontres';

import { CITIES } from './cities';
import { useCity } from './index';

export interface ZoneSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Minimoa+ : les deux réglages sont ouverts. */
  plus: boolean;
  /** Rayon actuel (« 10 », « 20 »). */
  km: string;
  /** Ville choisie à la main en ce moment (Minimoa+), sinon `null`. */
  chosenCity: string | null;
  /** Après un changement de ville : recentrer la carte. */
  onCityChanged?: () => void;
  /** Masquer « Voir la carte en détail » (on y est déjà). */
  onMap?: boolean;
}

/** Cadenas des réglages fermés sans Minimoa+. */
const Lock = () => (
  <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Verre name="cadenas" size={26} />
  </View>
);

export function ZoneSheet({ visible, onClose, plus, km, chosenCity, onCityChanged, onMap }: ZoneSheetProps) {
  const city = useCity();
  const [step, setStep] = useState<'menu' | 'city'>('menu');
  useEffect(() => {
    if (visible) setStep('menu');
  }, [visible]);
  const z = t.zoneSheet;
  // Fermé sans Minimoa+ : la feuille se ferme, l'offre monte sur ce réglage (son avantage en tête).
  const upsell = (reason: 'change_city' | 'far_away') => {
    onClose();
    setTimeout(() => openPlus(reason), 320);
  };
  const done = () => {
    onCityChanged?.();
    onClose();
  };

  if (step === 'city') {
    return (
      <SheetTemplate
        visible={visible}
        onClose={onClose}
        title={titleText(t.cityTitle)}
        closeLabel={t.back}
        scroll
        footer={
          chosenCity ? (
            <Button label={t.cityBack} variant="ghost" onPress={() => city.clear.mutate(undefined, { onSuccess: done })} loading={city.clear.isPending} />
          ) : undefined
        }
      >
        <Text size={15} muted>
          {t.cityText}
        </Text>
        <ChoiceGrid
          items={CITIES.map((c) => ({ key: c.id, label: t.cities[c.id] }))}
          selected={chosenCity ? (CITIES.find((c) => t.cities[c.id] === chosenCity)?.id ?? null) : null}
          onSelect={(id) => {
            const c = CITIES.find((x) => x.id === id);
            if (!c) return;
            city.choose.mutate({ label: t.cities[c.id], latitude: c.latitude, longitude: c.longitude }, { onSuccess: done });
          }}
        />
        {city.choose.isError ? <Banner tone="error" text={t.cityError} /> : null}
      </SheetTemplate>
    );
  }

  return (
    <SheetTemplate visible={visible} onClose={onClose} title={z.title} closeLabel={t.back}>
      <Text size={15} muted>
        {z.text(km)}
      </Text>
      <SettingsSection
        rows={[
          {
            key: 'city',
            title: z.city,
            subtitle: plus ? (chosenCity ? z.cityOn(chosenCity) : z.citySub) : z.locked,
            left: <Verre name="maison" size={30} />,
            right: plus ? undefined : <Lock />,
            chevron: plus,
            onPress: plus ? () => setStep('city') : () => upsell('change_city'),
            accessibilityLabel: plus ? z.city : z.lockedA11y(z.city),
          },
          {
            key: 'radius',
            title: z.radius,
            subtitle: plus ? z.radiusOn : `${z.radiusSub} ${z.locked}`,
            left: <Verre name="repere" size={30} />,
            right: plus ? undefined : <Lock />,
            chevron: false,
            onPress: plus ? undefined : () => upsell('far_away'),
            accessibilityLabel: plus ? `${z.radius}, ${z.radiusOn}` : z.lockedA11y(z.radius),
          },
        ]}
      />
      {onMap ? null : (
        <SettingsSection
          rows={[
            {
              key: 'map',
              title: z.list,
              onPress: () => {
                onClose();
                router.push('/carte');
              },
            },
          ]}
        />
      )}
    </SheetTemplate>
  );
}
