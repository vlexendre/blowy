import { useState } from 'react';
import { errorText, useApi, useLoad } from '../data';
import { fmtDateTime, fmtInt } from '../format';
import { Empty, ErrorBox, TableSkeleton } from '../ui';

/**
 * Villes ouvertes (fondateur, 10/12) : les plans s'ouvrent ville par ville, ici, sans code. Une ville ouverte est vue,
 * posée et rejointe dans l'app (sa ville gratuite, les autres avec Minimoa+). Ouvrir une commune qui a des lieux validés
 * la crée (centre et rayon tirés de ses lieux) ; fermer la retire du Quartier (les plans déjà posés restent jusqu'à leur
 * fin). Chaque geste est confirmé et va au journal (`city_open`, `city_close`).
 */
export function Cities() {
  const api = useApi();
  const { data, error, loading, reload } = useLoad((a) => a.cities(), 'cities');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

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
  const toggle = (id: string, name: string, open: boolean) => {
    const text = open
      ? `Ouvrir les plans à ${name} ? Ses habitants pourront voir, poser et rejoindre des plans dès maintenant (lieux validés seulement).`
      : `Fermer les plans à ${name} ? La ville disparaît du Quartier ; les plans déjà posés vont jusqu’à leur fin.`;
    if (window.confirm(text)) void act(() => api.setCity(id, { open, confirm: true }));
  };
  const openCandidate = (id: string) => {
    const name = window.prompt(`Nom affiché de la ville « ${id} » (ex. « Saint-Étienne ») :`);
    if (!name?.trim()) return;
    if (window.confirm(`Ouvrir les plans à ${name.trim()} ? Centre et rayon seront tirés de ses lieux validés.`)) void act(() => api.setCity(id, { open: true, confirm: true, name: name.trim() }));
  };

  return (
    <>
      <div className="head">
        <h1 tabIndex={-1}>Villes</h1>
      </div>
      <p className="muted small">Les lieux de toute la France sont importés en « à valider ». Une ville ne s’ouvre aux plans qu’ici, avec des lieux publics validés.</p>
      {actionError && (
        <p className="muted" role="alert">
          {actionError}
        </p>
      )}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? <TableSkeleton cols={5} /> : null}
      {data && (
        <div className="table-wrap section">
          <table>
            <thead>
              <tr>
                <th>Ville</th>
                <th>Département</th>
                <th>Lieux validés / à valider</th>
                <th>État</th>
                <th>Geste</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((c) => (
                <tr key={c.id}>
                  <td>
                    <strong>{c.name}</strong>
                    <div className="muted small">{`${c.id} · rayon ${c.radiusKm} km`}</div>
                  </td>
                  <td>{c.departement}</td>
                  <td>{`${fmtInt(c.places.listed)} / ${fmtInt(c.places.draft)}`}</td>
                  <td>{c.open ? `Ouverte${c.openedAt ? ` · ${fmtDateTime(c.openedAt)}` : ''}${c.openedBy ? ` · ${c.openedBy}` : ''}` : 'Fermée'}</td>
                  <td>
                    <button type="button" className="btn" disabled={busy} onClick={() => toggle(c.id, c.name, !c.open)}>
                      {c.open ? 'Fermer' : 'Ouvrir'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <h2 className="section">Communes à ouvrir</h2>
      {data && data.candidates.length === 0 ? <Empty title="Aucune autre commune n’a de lieux" /> : null}
      {data && data.candidates.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Commune</th>
                <th>Département</th>
                <th>Lieux validés / à valider</th>
                <th>Geste</th>
              </tr>
            </thead>
            <tbody>
              {data.candidates.map((c) => (
                <tr key={c.id}>
                  <td>{c.id}</td>
                  <td>{c.departement ?? '—'}</td>
                  <td>{`${fmtInt(c.listed)} / ${fmtInt(c.draft)}`}</td>
                  <td>
                    <button type="button" className="btn" disabled={busy || c.listed === 0} onClick={() => openCandidate(c.id)}>
                      Ouvrir
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
