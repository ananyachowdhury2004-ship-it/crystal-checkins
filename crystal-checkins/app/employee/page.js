'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/session';
import { DIMENSIONS, avg, monthLabel, callAI } from '@/lib/util';
import { Header, ScoreBar } from '@/components/ui';

export default function EmployeePage() {
  const user = useSession('employee');
  const [reviews, setReviews] = useState(null);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from('reviews').select('*').eq('employee_id', user.id).order('month', { ascending: false })
      .then(({ data, error }) => (error ? setError(error.message) : setReviews(data)));
  }, [user]);

  async function summarise() {
    setBusy(true); setError('');
    try {
      const last3 = reviews.slice(0, 3).reverse().map(({ month, output_quality, attendance, teamwork, comment }) => ({ month, output_quality, attendance, teamwork, comment }));
      setSummary(await callAI('trend', { audience: 'employee', employee: user.name, reviews: last3 }));
    } catch (e) { setError(e.message); }
    setBusy(false);
  }

  if (!user) return null;

  return (
    <>
      <Header user={user} />
      <main className="employee">
        <h1>Hi {user.name.split(' ')[0]}, here is your feedback</h1>

        {error && <p className="error" role="alert">{error}</p>}
        {reviews === null && !error && <p className="muted">Loading your reviews...</p>}
        {reviews?.length === 0 && <p className="empty">No reviews yet. Your manager's feedback will show up here after your first monthly check-in.</p>}

        {reviews?.length > 0 && (
          <>
            <section className="summary">
              <div>
                <h2>Last 3 months in plain English</h2>
                <p className="muted">An AI summary of your scores and comments, with ideas for next month.</p>
              </div>
              <button className="btn primary" onClick={summarise} disabled={busy || reviews.length < 2}>
                {busy ? 'Summarising...' : summary ? 'Refresh summary' : 'Summarise'}
              </button>
              {reviews.length < 2 && <p className="muted full">Available after your second review.</p>}
              {summary && <p className="ai-box full" aria-live="polite">{summary}</p>}
            </section>

            <ol className="timeline">
              {reviews.map((r, i) => {
                const prev = reviews[i + 1];
                const delta = prev ? avg(r) - avg(prev) : null;
                return (
                  <li key={r.id}>
                    <span className="node" aria-hidden="true" />
                    <article className="entry">
                      <header>
                        <h2>{monthLabel(r.month)}</h2>
                        <span className="avg">Average {avg(r).toFixed(1)}
                          {delta !== null && Math.abs(delta) >= 0.05 && (
                            <span className={delta > 0 ? 'up' : 'down'}> {delta > 0 ? 'up' : 'down'} {Math.abs(delta).toFixed(1)}</span>
                          )}
                        </span>
                      </header>
                      <dl className="scores">
                        {DIMENSIONS.map((d) => (
                          <div key={d.key}><dt>{d.label}</dt><dd><ScoreBar value={r[d.key]} /><span>{r[d.key]}/5</span></dd></div>
                        ))}
                      </dl>
                      <p className="comment-text">{r.comment}</p>
                      <footer className="muted">From {r.reviewer}</footer>
                    </article>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </main>
    </>
  );
}
