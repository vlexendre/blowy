import { useState } from 'react';
import { useLoad } from '../data';
import { fmtDay, fmtInt, fmtPct } from '../format';
import { Empty, ErrorBox, Segmented, TableSkeleton } from '../ui';

const WEEKS = [
  ['4', '4 semaines'],
  ['8', '8 semaines'],
  ['12', '12 semaines'],
] as const;
const CITY: Record<string, string> = { paris: 'Paris', lyon: 'Lyon', marseille: 'Marseille', bordeaux: 'Bordeaux', lille: 'Lille', autre: 'Autre' };

/** Plans : posés, confirmés, taux de confirmation, annulés, par ville et par semaine (chiffres agrégés). */
export function PlanStats() {
  const [weeks, setWeeks] = useState<(typeof WEEKS)[number][0]>('8');
  const { data, error, loading, reload } = useLoad((a) => a.planStats(Number(weeks)), `plan-stats:${weeks}`);
  return (
    <>
      <div className="head">
        <h1 tabIndex={-1}>Plans</h1>
        <Segmented label="Période" value={weeks} options={WEEKS} onChange={setWeeks} />
      </div>
      <p className="muted small section">
        Taux de confirmation : part des plans finis (passés, annulés, expirés) qui ont été confirmés ; un plan en cours ne compte pas encore.
        {data ? ` Sur la période : ${fmtInt(data.totals.posed)} posés, ${fmtInt(data.totals.confirmed)} confirmés, taux ${data.totals.confirmationRate === null ? '—' : fmtPct(data.totals.confirmationRate)}.` : ''}
      </p>
      {error && <ErrorBox message={error} onRetry={reload} />}
      {loading && !data ? <TableSkeleton cols={9} /> : null}
      {data && data.rows.length === 0 ? <Empty title="Aucun plan sur la période" /> : null}
      {data && data.rows.length > 0 ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Semaine du</th>
                <th>Ville</th>
                <th className="num">Posés</th>
                <th className="num">Confirmés</th>
                <th className="num">Taux</th>
                <th className="num">Ont eu lieu</th>
                <th className="num">Annulés</th>
                <th className="num">Pas assez de monde</th>
                <th className="num">Retirés</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={`${r.week}|${r.city}`}>
                  <td>{fmtDay(r.week)}</td>
                  <td>{CITY[r.city] ?? r.city}</td>
                  <td className="num">{fmtInt(r.posed)}</td>
                  <td className="num">{fmtInt(r.confirmed)}</td>
                  <td className="num">{r.confirmationRate === null ? '—' : fmtPct(r.confirmationRate)}</td>
                  <td className="num">{fmtInt(r.tookPlace)}</td>
                  <td className="num">{fmtInt(r.cancelled)}</td>
                  <td className="num">{fmtInt(r.notEnough)}</td>
                  <td className="num">{fmtInt(r.removed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
