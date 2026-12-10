import type { AdminPlanTitle } from '@blowy/contract';
import { useState } from 'react';
import { errorText, useApi, useLoad } from '../data';
import { fmtDateTime, fmtInt } from '../format';
import { Empty, ErrorBox, Segmented, TableSkeleton } from '../ui';

const PLAN_CITY_NAMES = { paris: 'Paris', lyon: 'Lyon', marseille: 'Marseille', bordeaux: 'Bordeaux', lille: 'Lille' } as const;
type City = 'all' | keyof typeof PLAN_CITY_NAMES;
const CITIES: readonly (readonly [City, string])[] = [['all', 'Toutes'], ...(Object.entries(PLAN_CITY_NAMES) as [City, string][])];

/**
 * Titres à relire (ADR 0001 §5, 4) : tous les titres de plans vivants pas encore relus, les plans masqués (deux
 * signalements) d'abord, puis les plus risqués (doute de l'IA), puis les plus anciens. Deux gestes, confirmés et
 * journalisés : « C’est bon » (le plan redevient visible) et « Retirer » (le plan est retiré, chaque place prévenue).
 */
export function PlanTitles() {
  const api = useApi();
  const [city, setCity] = useState<City>('all');
  const { data, error, loading, reload } = useLoad((a) => a.planTitles(city === 'all' ? undefined : city), `titles:${city}`);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [actionError, setActionError] = useState<string | null>(null);

  const decide = async (t: AdminPlanTitle, decision: 'ok' | 'remove') => {
    const question =
      decision === 'ok'
        ? `Valider le titre « ${t.title} » ?${t.hidden ? ' Le plan redeviendra visible.' : ''}`
        : `Retirer le plan « ${t.title} » ? Il disparaît pour tout le monde et chaque place est prévenue. Ce geste est journalisé.`;
    if (!window.confirm(question)) return;
    setBusy(t.id);
    setActionError(null);
    try {
      await api.decidePlanTitle(t.id, decision);
      setDone((d) => new Set(d).add(t.id));
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(null);
    }
  };

  const items = (data?.items ?? []).filter((t) => !done.has(t.id));
  const hidden = items.filter((t) => t.hidden).length;

  return (
    <>
      <div className="head">
        <h1 tabIndex={-1}>Titres à relire</h1>
        <Segmented label="Ville" value={city} options={CITIES} onChange={(c) => (setCity(c), setDone(new Set()))} />
      </div>
      <p className="muted small section">
        Les plans masqués (deux signalements) d’abord, puis ceux où l’IA a hésité, puis les plus anciens. {data ? `${fmtInt(items.length)} en attente${hidden ? `, dont ${fmtInt(hidden)} masqué${hidden > 1 ? 's' : ''}` : ''}.` : ''}
      </p>
      {actionError && (
        <p className="muted" role="alert">
          {actionError}
        </p>
      )}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? <TableSkeleton cols={6} /> : null}
      {data && items.length === 0 ? <Empty title="Aucun titre à relire" /> : null}
      {data && items.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Titre</th>
                <th>Ville</th>
                <th>Quand</th>
                <th className="num">Risque</th>
                <th className="num">Signalements</th>
                <th>Décision</th>
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <tr key={t.id}>
                  <td>
                    <strong>{t.title}</strong>
                    {t.hidden && (
                      <span className="badge late" style={{ marginLeft: 6 }}>
                        masqué
                      </span>
                    )}
                    <div className="muted small">posé {fmtDateTime(t.createdAt)}</div>
                  </td>
                  <td>{PLAN_CITY_NAMES[t.city as keyof typeof PLAN_CITY_NAMES] ?? t.city}</td>
                  <td>{fmtDateTime(t.startsAt)}</td>
                  <td className="num">{t.risk > 0 ? <span className="badge warn">{fmtInt(t.risk)}</span> : '—'}</td>
                  <td className="num">{fmtInt(t.reports)}</td>
                  <td style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn" disabled={busy !== null} onClick={() => void decide(t, 'ok')}>
                      C’est bon
                    </button>
                    <button type="button" className="btn" disabled={busy !== null} onClick={() => void decide(t, 'remove')}>
                      Retirer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
