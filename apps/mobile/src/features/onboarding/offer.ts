/**
 * L'offre de fin d'inscription (W-A9) ne se montre qu'une fois par appareil : la marque est gardée (AsyncStorage,
 * localStorage sur le web) et en mémoire.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'minimoa:offre-inscription';
let seen = false;

export async function onboardingOfferSeen(): Promise<boolean> {
  if (seen) return true;
  seen = (await AsyncStorage.getItem(KEY).catch(() => null)) === '1';
  return seen;
}

export async function markOnboardingOfferSeen(): Promise<void> {
  seen = true;
  await AsyncStorage.setItem(KEY, '1').catch(() => undefined);
}

/** Après le premier bonjour, ou sans lui : les alertes (W-A7), puis la photo prise sur le moment. */
export const ONBOARDING_ALERTS = '/pet/notifications?then=verif';
