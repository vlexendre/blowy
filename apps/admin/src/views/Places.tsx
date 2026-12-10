import type { AdminPlace } from '@blowy/contract';
import { type FormEvent, useState } from 'react';
import { errorText, useApi, useDebounced, useLoad } from '../data';
import { fmtDateTime, fmtInt } from '../format';
import { Empty, ErrorBox, Segmented, TableSkeleton } from '../ui';

/** Les départements (codes INSEE) pour le filtre : 01 à 95 (2A, 2B), 971 à 976. */
const DEPARTEMENTS: readonly string[] = [
  ...Array.from({ length: 95 }, (_, i) => String(i + 1).padStart(2, '0')).flatMap((d) => (d === '20' ? ['2A', '2B'] : [d])),
  '971',
  '972',
  '973',
  '974',
  '976',
];
/** Taille d'un envoi de validation (limite du contrat). */
const BATCH = 200;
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
 * Lieux (ADR 0001 §7 ; France entière le 10/12) : seul un lieu validé à la main est proposé dans l'app. Par ville
 * (commune) ou par département, un type au choix ; les propositions de l'app d'abord, le compte par statut. Valider exige
 * de confirmer « c'est un lieu public », un par un ou par lot (sélection, ou « tous les <type> affichés »). Qui a proposé
 * un lieu n'est jamais montré. Lieux importés : © les contributeurs d'OpenStreetMap (ODbL).
 */
export function Places() {
  const api = useApi();
  const [mode, setMode] = useState<'city' | 'dept'>('city');
  const [cityInput, setCityInput] = useState('paris');
  const city = useDebounced(cityInput.trim().toLowerCase());
  const [dept, setDept] = useState('75');
  const [kind, setKind] = useState<AdminPlace['kind'] | ''>('');
  const [status, setStatus] = useState<Status>('draft');
  const [query, setQuery] = useState('');
  const q = useDebounced(query);
  const where = { ...(mode === 'city' ? { cityId: city } : { departement: dept }), ...(kind ? { kind } : {}) };
  const { data, error, loading, reload } = useLoad((a) => a.places(where, status, q || undefined), `places:${mode}:${city}:${dept}:${kind}:${status}:${q}`);
  const cities = useLoad((a) => a.cities(), 'cities');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [editing, setEditing] = useState<AdminPlace | null>(null);

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      setSelected(new Set());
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
  /** Validation par lot : rappelle « lieux publics », puis envoie par paquets de 200 (journal : une ligne par lieu). */
  const validateMany = (ids: readonly string[], label: string) => {
    if (ids.length === 0) return;
    if (!window.confirm(`Valider ${ids.length} ${label} ? Chacun doit être un lieu public (on peut s’y retrouver sans être chez quelqu’un). Ils seront proposés dans l’app.`)) return;
    void act(async () => {
      for (let i = 0; i < ids.length; i += BATCH) await api.reviewPlaces({ ids: ids.slice(i, i + BATCH), decision: 'list', publicPlace: true });
    });
  };
  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const shown = data?.items.filter((p) => p.status !== 'listed') ?? [];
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
        <Segmented label="Filtre" value={mode} options={[['city', 'Par ville'], ['dept', 'Par département']] as const} onChange={setMode} />
      </div>
      <div className="section" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        {mode === 'city' ? (
          <label className="field">
            Ville (identifiant)
            <input className="input" list="known-cities" value={cityInput} onChange={(e) => setCityInput(e.target.value)} aria-label="Ville" />
            <datalist id="known-cities">
              {[...(cities.data?.items.map((c) => [c.id, c.name] as const) ?? []), ...(cities.data?.candidates.map((c) => [c.id, `${c.id} (${c.departement ?? '?'})`] as const) ?? [])].map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </datalist>
          </label>
        ) : (
          <label className="field">
            Département
            <select className="input" value={dept} onChange={(e) => setDept(e.target.value)}>
              {DEPARTEMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          Type
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value as AdminPlace['kind'] | '')}>
            <option value="">Tous</option>
            {Object.entries(KINDS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="section" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <Segmented label="Statut" value={status} options={STATUSES.map(([k, v]) => [k, data ? `${v} · ${fmtInt(data.counts[k])}` : v] as const)} onChange={setStatus} />
        <input className="input" type="search" placeholder="Chercher un nom" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Chercher un lieu par son nom" />
      </div>
      <p className="muted small">Seul un lieu validé ici est proposé dans l’app. Lieux importés : © les contributeurs d’OpenStreetMap (licence ODbL).</p>
      {status !== 'listed' && shown.length > 0 && (
        <div className="section" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="btn" disabled={busy || selected.size === 0} onClick={() => validateMany([...selected], 'lieux sélectionnés')}>
            Valider la sélection ({fmtInt(selected.size)})
          </button>
          {kind && (
            <button type="button" className="btn" disabled={busy} onClick={() => validateMany(shown.map((p) => p.id), `lieux « ${KINDS[kind]} » affichés`)}>
              Valider tous les « {KINDS[kind]} » affichés ({fmtInt(shown.length)})
            </button>
          )}
        </div>
      )}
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
      {loading && !data ? <TableSkeleton cols={7} /> : null}
      {data && data.items.length === 0 ? <Empty title="Aucun lieu ici" /> : null}
      {data && data.items.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>
                  <input
                    type="checkbox"
                    aria-label="Tout sélectionner"
                    checked={shown.length > 0 && shown.every((p) => selected.has(p.id))}
                    onChange={(e) => setSelected(e.target.checked ? new Set(shown.map((p) => p.id)) : new Set())}
                  />
                </th>
                <th>Lieu</th>
                <th>Type</th>
                <th>Commune</th>
                <th>Source</th>
                <th>Carte</th>
                <th>Décision</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((p) => (
                <tr key={p.id}>
                  <td>{p.status !== 'listed' && <input type="checkbox" aria-label={`Sélectionner ${p.name}`} checked={selected.has(p.id)} onChange={() => toggle(p.id)} />}</td>
                  <td>
                    <strong>{p.name}</strong>
                    <div className="muted small">{p.street ?? 'rue inconnue'}</div>
                    {p.note && <div className="muted small">« {p.note} »</div>}
                  </td>
                  <td>{KINDS[p.kind]}</td>
                  <td>
                    {p.city}
                    <div className="muted small">{`${p.zoneId}${p.departement ? ` · ${p.departement}` : ''}`}</div>
                  </td>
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
