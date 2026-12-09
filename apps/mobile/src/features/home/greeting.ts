/** « Bonjour » de 5 h à 18 h, « Bonsoir » ensuite (heure du téléphone). */
export function isEvening(now: Date = new Date()): boolean {
  const h = now.getHours();
  return h >= 18 || h < 5;
}
