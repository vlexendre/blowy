/**
 * Ancienne étape « Date de naissance » : depuis W-A5, la date se tape sur « Et toi ? » avec le prénom. Un brouillon
 * arrêté ici (ancienne version de l'app) y reprend.
 */
import { Redirect } from 'expo-router';

export default function Naissance() {
  return <Redirect href="/(onboarding)/prenom" />;
}
