/**
 * Page /p/<code> (V7-PlanWeb) : ce que l'API publique dit du plan, rien de plus (titre, moment, type de lieu, quartier,
 * places libres, espèce des minimoas). Plan passé, annulé ou complet : « Plan passé, d’autres ce soir. » ; introuvable :
 * la page le dit. « Ouvrir dans Minimoa » ouvre minimoa://p/CODE.
 */
import type { PublicPlan } from '@blowy/contract';
import { api, failureOf } from '../lib/api';
import { readCode } from '../lib/code';
import { setPetImage } from '../lib/pet';
import { DEEP_LINK_SCHEME } from '../config/site';
import { fill, publicText } from '../content/public';
import { planWebText } from '../content/plan-web';
import { currentLocale } from '../i18n/client';
import { onRetry, showState } from './public-page';

const locale = currentLocale();
const t = planWebText[locale];
const { common } = publicText[locale];
const code = readCode('p');
const errorText = document.querySelector<HTMLElement>('[data-state="error"] .pub-text');
/** Les cinq villes sont à l'heure de Paris. */
const TIME_ZONE = 'Europe/Paris';

function hour(iso: string): string {
  const d = new Date(iso);
  if (locale === 'fr') {
    const [h, m] = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: TIME_ZONE }).format(d).split(':');
    return m === '00' ? `${Number(h)} h` : `${Number(h)} h ${m}`;
  }
  return new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: TIME_ZONE }).format(d);
}

function when(plan: PublicPlan): string {
  const day =
    plan.moment === 'tonight'
      ? t.tonight
      : (() => {
          const w = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: TIME_ZONE }).format(new Date(plan.startsAt));
          return w.charAt(0).toUpperCase() + w.slice(1);
        })();
  return [day, hour(plan.startsAt), t.kinds[plan.kind], plan.zone.name].join(' · ');
}

function render(plan: PublicPlan): void {
  const title = document.querySelector<HTMLElement>('[data-plan-title]');
  if (title) title.textContent = plan.title;
  const free = Math.max(0, plan.capacity - plan.seatsTaken);
  const open = plan.open && free > 0;
  const block = document.querySelector<HTMLElement>('[data-plan-open]');
  const past = document.querySelector<HTMLElement>('[data-plan-past]');
  if (block) block.hidden = !open;
  if (past) past.hidden = open;
  if (open) {
    const w = document.querySelector<HTMLElement>('[data-plan-when]');
    if (w) w.textContent = when(plan);
    const seats = document.querySelector<HTMLElement>('[data-plan-seats]');
    if (seats) seats.textContent = free === 1 ? t.seatOne : fill(t.seatMany, { n: free });
    const table = document.querySelector<HTMLElement>('[data-plan-table]');
    if (table) {
      const items: HTMLElement[] = plan.pets.map((pet) => {
        const li = document.createElement('li');
        li.className = 'plan-moa';
        const img = document.createElement('img');
        img.width = 56;
        img.height = 56;
        img.loading = 'lazy';
        setPetImage(img, pet.species, 'neutre', '');
        li.append(img);
        return li;
      });
      for (let i = 0; i < free; i++) items.push(Object.assign(document.createElement('li'), { className: 'plan-free', ariaHidden: 'true' }));
      table.replaceChildren(...items);
      table.setAttribute('aria-label', fill(t.tableAria, { n: plan.pets.length, free }));
    }
  }
  const link = document.querySelector<HTMLAnchorElement>('[data-open]');
  if (link && code) link.href = `${DEEP_LINK_SCHEME}p/${encodeURIComponent(code)}`;
}

async function load(): Promise<void> {
  if (!code) return showState('not_found', false);
  showState('loading', false);
  try {
    render(await api.plans.publicPlan(code));
    showState('ready');
  } catch (e) {
    const kind = failureOf(e);
    if (kind === 'not_found' || kind === 'invalid') return showState('not_found');
    if (errorText) errorText.textContent = kind === 'network' ? common.networkText : kind === 'rate_limited' ? common.busyText : common.genericText;
    showState('error');
  }
}

onRetry(() => void load());
void load();
