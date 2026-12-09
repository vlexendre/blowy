import type { AdminPlace } from '@blowy/contract';
import { type FormEvent, useState } from 'react';
import { errorText, useApi, useDebounced, useLoad } from '../data';
import { fmtDateTime, fmtInt } from '../format';
import { Empty, ErrorBox, Segmented, TableSkeleton } from '../ui';

const CITIES = [
  ['paris', 'Paris'],
  ['lyon', 'Lyon'],
  ['marseille', 'Marseille'],
  ['bordeaux', 'Bordeaux'],
  ['lille', 'Lille'],
] as const;
type City = (typeof CITIES)[number][0];
const STATUSES = [
  ['draft', 'À valider'],
  ['listed', 'Validés'],
  ['retired', 'Refusés'],
] as const;
type Status = (typeof STATUSES)[number][0];
const KINDS: Record<AdminPlace['kind'], string> = {
  bar: 'Bar',
  bistrot: 'Bistrot',
  cafe: 'Café',
  restaurant: 'Restaurant',
  cafe_jeux: 'Café-jeux',
  cinema: 'Cinéma',
  musee: 'Musée',
  marche: 'Marché',
  parc: 'Parc',
  place: 'Place',
  balade: 'Balade',
};
const SOURCES: Record<string, string> = { osm: 'OpenStreetMap', team: 'Équipe', ambassador: 'Ambassadeur', suggestion: 'Proposé dans l’app' };

/**
 * Lieux (ADR 0001 §7) : seul un lieu validé à la main est proposé dans l'app. Par ville ; les propositions de l'app
 * d'abord. Valider exige de confirmer « c'est un lieu public » ; on peut corriger le nom, le type et la rue avant.
 * Qui a proposé un lieu n'est jamais montré. Lieux importés : © les contributeurs d'OpenStreetMap (ODbL).
 */
export function Places() {
  const api = useApi();
  const [city, setCity] = useState<City>('paris');
  const [status, setStatus] = useState<Status>('draft');
  const [query, setQuery] = useState('');
  const q = useDebounced(query);
  const { data, error, loading, reload } = useLoad((a) => a.places(city, status, q || undefined), `places:${city}:${status}:${q}`);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminPlace | null>(null);

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      reload();
    } catch (err) {
      setActionError(errorText(err));
    } finally {
      setBusy(false);
    }
  };
  const validate = (p: AdminPlace) => {
    if (window.confirm(`« ${p.name} » est-il bien un lieu public (on peut s’y retrouver sans être chez quelqu’un) ? Il sera proposé dans l’app.`)) {
      void act(() => api.reviewPlaces({ ids: [p.id], decision: 'list', publicPlace: true }));
    }
  };
  const refuse = (p: AdminPlace) => {
    if (window.confirm(`Refuser « ${p.name} » ? Il ne sera pas proposé.`)) void act(() => api.reviewPlaces({ ids: [p.id], decision: 'retire' }));
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const p = editing;
    void act(async () => {
      await api.editPlace(p.id, { name: p.name, kind: p.kind, street: p.street });
      setEditing(null);
    });
  };

  return (
    <>
      <div className="head">
        <h1 tabIndex={-1}>Lieux</h1>
        <Segmented label="Ville" value={city} options={CITIES} onChange={setCity} />
      </div>
      <div className="section" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <Segmented label="Statut" value={status} options={STATUSES.map(([k, v]) => [k, data ? `${v} · ${fmtInt(data.counts[k])}` : v] as const)} onChange={setStatus} />
        <input className="input" type="search" placeholder="Chercher un nom" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Chercher un lieu par son nom" />
      </div>
      <p className="muted small">Seul un lieu validé ici est proposé dans l’app. Lieux importés : © les contributeurs d’OpenStreetMap (licence ODbL).</p>
      {actionError && (
        <p className="muted" role="alert">
          {actionError}
        </p>
      )}
      {editing && (
        <form className="card section" onSubmit={save} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <label className="field">
            Nom
            <input className="input" value={editing.name} maxLength={120} required onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
          </label>
          <label className="field">
            Type
            <select className="input" value={editing.kind} onChange={(e) => setEditing({ ...editing, kind: e.target.value as AdminPlace['kind'] })}>
              {Object.entries(KINDS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Rue (sans numéro)
            <input className="input" value={editing.street ?? ''} maxLength={160} onChange={(e) => setEditing({ ...editing, street: e.target.value || null })} />
          </label>
          <button type="submit" className="btn primary" disabled={busy}>
            Enregistrer
          </button>
          <button type="button" className="btn" onClick={() => setEditing(null)}>
            Annuler
          </button>
        </form>
      )}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? <TableSkeleton cols={6} /> : null}
      {data && data.items.length === 0 ? <Empty title="Aucun lieu ici" /> : null}
      {data && data.items.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Lieu</th>
                <th>Type</th>
                <th>Zone</th>
                <th>Source</th>
                <th>Carte</th>
                <th>Décision</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    <div className="muted small">{p.street ?? 'rue inconnue'}</div>
                    {p.note && <div className="muted small">« {p.note} »</div>}
                  </td>
                  <td>{KINDS[p.kind]}</td>
                  <td>{p.zoneId}</td>
                  <td>
                    {SOURCES[p.source] ?? p.source}
                    {p.reviewedBy && <div className="muted small">{`${p.status === 'listed' ? 'validé' : 'relu'} par ${p.reviewedBy}${p.reviewedAt ? ` · ${fmtDateTime(p.reviewedAt)}` : ''}`}</div>}
                  </td>
                  <td>
                    <a href={`https://www.openstreetmap.org/?mlat=${p.point.latitude}&mlon=${p.point.longitude}#map=18/${p.point.latitude}/${p.point.longitude}`} target="_blank" rel="noreferrer noopener">
                      Voir
                    </a>
                  </td>
                  <td style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="btn" disabled={busy} onClick={() => setEditing(p)}>
                      Corriger
                    </button>
                    {p.status !== 'listed' && (
                      <button type="button" className="btn" disabled={busy} onClick={() => validate(p)}>
                        Valider
                      </button>
                    )}
                    {p.status !== 'retired' && (
                      <button type="button" className="btn" disabled={busy} onClick={() => refuse(p)}>
                        Refuser
                      </button>
                    )}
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
