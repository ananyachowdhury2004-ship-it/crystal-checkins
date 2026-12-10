'use client';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useSession } from '@/lib/session';
import { EMPLOYEES } from '@/lib/users';
import { DIMENSIONS, currentMonth, monthLabel, callAI } from '@/lib/util';
import { Header, ScorePicker, ScoreBar } from '@/components/ui';

const EMPTY = { output_quality: 0, attendance: 0, teamwork: 0 };
const CHIPS = ["Who hasn't been reviewed this month?", 'Who might need extra support?', 'Who improved the most recently?'];

export default function ManagerPage() {
  const user = useSession('manager');
  const [reviews, setReviews] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [month, setMonth] = useState(currentMonth());
  const [empId, setEmpId] = useState(EMPLOYEES[0].id);
  const [scores, setScores] = useState(EMPTY);
  const [comment, setComment] = useState('');
  const [coach, setCoach] = useState(null);
  const [trend, setTrend] = useState('');
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [askError, setAskError] = useState('');

  async function load() {
    const { data, error } = await supabase.from('reviews').select('*').order('month', { ascending: false });
    if (error) setLoadError(error.message);
    else { setReviews(data); setLoadError(''); }
    setLoaded(true);
  }
  useEffect(() => { if (user) load(); }, [user]);

  const emp = EMPLOYEES.find((e) => e.id === empId);
  const byKey = useMemo(() => Object.fromEntries(reviews.map((r) => [`${r.employee_id}|${r.month}`, r])), [reviews]);
  const existing = byKey[`${empId}|${month}`];
  const history = useMemo(
    () => reviews.filter((r) => r.employee_id === empId).sort((a, b) => a.month.localeCompare(b.month)),
    [reviews, empId]
  );
  const doneCount = EMPLOYEES.filter((e) => byKey[`${e.id}|${month}`]).length;

  // Load the saved review into the form when the employee or month changes.
  useEffect(() => {
    const r = byKey[`${empId}|${month}`];
    setScores(r ? { output_quality: r.output_quality, attendance: r.attendance, teamwork: r.teamwork } : EMPTY);
    setComment(r ? r.comment : '');
    setCoach(null); setTrend(''); setMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empId, month, loaded]);

  const complete = scores.output_quality && scores.attendance && scores.teamwork && comment.trim();

  async function runCoach() {
    setBusy('coach'); setMsg(null);
    try { setCoach(await callAI('coach', { employee: emp.name, scores, comment })); }
    catch (e) { setMsg({ type: 'error', text: e.message }); }
    setBusy('');
  }

  async function save() {
    setBusy('save'); setMsg(null);
    const { error } = await supabase.from('reviews').upsert(
      { employee_id: emp.id, employee_name: emp.name, month, ...scores, comment: comment.trim(), reviewer: user.name },
      { onConflict: 'employee_id,month' }
    );
    if (error) setMsg({ type: 'error', text: `Could not save: ${error.message}` });
    else { await load(); setMsg({ type: 'ok', text: `Saved ${emp.name}'s review for ${monthLabel(month)}.` }); }
    setBusy('');
  }

  async function runTrend() {
    setBusy('trend'); setMsg(null);
    try {
      const last3 = history.slice(-3).map(({ month, output_quality, attendance, teamwork, comment }) => ({ month, output_quality, attendance, teamwork, comment }));
      setTrend(await callAI('trend', { audience: 'manager', employee: emp.name, reviews: last3 }));
    } catch (e) { setMsg({ type: 'error', text: e.message }); }
    setBusy('');
  }

  async function runAsk(q) {
    const text = (q ?? question).trim();
    if (!text) return;
    setQuestion(text); setBusy('ask'); setAskError(''); setAnswer('');
    try { setAnswer(await callAI('ask', { question: text, month, reviews })); }
    catch (e) { setAskError(e.message); }
    setBusy('');
  }

  if (!user) return null;

  return (
    <>
      <Header user={user} />
      <div className="manager-grid">
        <aside className="panel roster">
          <label className="month-pick">Review month
            <input type="month" value={month} max={currentMonth()} onChange={(e) => e.target.value && setMonth(e.target.value)} />
          </label>
          <p className="progress"><strong>{doneCount} of {EMPLOYEES.length}</strong> reviewed for {monthLabel(month)}</p>
          <progress max={EMPLOYEES.length} value={doneCount} aria-label="Reviews completed" />
          <ul>
            {EMPLOYEES.map((e) => (
              <li key={e.id}>
                <button className={e.id === empId ? 'row sel' : 'row'} onClick={() => setEmpId(e.id)}>
                  <span>{e.name}</span>
                  <span className={byKey[`${e.id}|${month}`] ? 'tag done' : 'tag'}>{byKey[`${e.id}|${month}`] ? 'Reviewed' : 'Pending'}</span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <main className="panel review">
          <h1>{emp.name}</h1>
          <p className="muted">{monthLabel(month)} {existing ? 'review (editing saved review)' : 'review'}</p>
          {loadError && <p className="error" role="alert">Could not load reviews: {loadError}. Check your Supabase settings.</p>}

          {DIMENSIONS.map((d) => (
            <ScorePicker key={d.key} label={d.label} value={scores[d.key]} onChange={(n) => setScores({ ...scores, [d.key]: n })} />
          ))}

          <label className="comment">Written feedback
            <textarea rows={5} value={comment} onChange={(e) => setComment(e.target.value)}
              placeholder="What went well, what to improve, and a specific example." />
          </label>

          <div className="actions">
            <button className="btn" onClick={runCoach} disabled={!complete || busy === 'coach'}>
              {busy === 'coach' ? 'Checking...' : 'Check my feedback with AI'}
            </button>
            <button className="btn primary" onClick={save} disabled={!complete || busy === 'save'}>
              {busy === 'save' ? 'Saving...' : existing ? 'Update review' : 'Submit review'}
            </button>
          </div>
          {msg && <p className={msg.type === 'ok' ? 'ok' : 'error'} role="status">{msg.text}</p>}

          {coach && (
            <section className="ai-box" aria-live="polite">
              <h2>Feedback check</h2>
              {coach.flags?.length > 0 ? (
                <ul className="flags">
                  {coach.flags.map((f, i) => <li key={i}><strong>{f.dimension.replace('_', ' ')}:</strong> {f.issue}</li>)}
                </ul>
              ) : <p className="ok">Scores and comment are consistent.</p>}
              {coach.specificity === 'vague' && <p>This comment is vague. Employees act on examples.</p>}
              {coach.suggestions?.length > 0 && (
                <>
                  <p className="label">Questions that would make it more specific</p>
                  <ul>{coach.suggestions.map((s, i) => <li key={i}>{s}</li>)}</ul>
                </>
              )}
              {coach.improved_comment && (
                <>
                  <p className="label">Suggested rewrite</p>
                  <blockquote>{coach.improved_comment}</blockquote>
                  <button className="btn" onClick={() => setComment(coach.improved_comment)}>Use this rewrite</button>
                </>
              )}
            </section>
          )}

          <section className="history">
            <div className="history-head">
              <h2>Past reviews</h2>
              <button className="btn" onClick={runTrend} disabled={busy === 'trend' || history.length < 2}>
                {busy === 'trend' ? 'Summarising...' : 'Summarise last 3 months'}
              </button>
            </div>
            {trend && <p className="ai-box trend">{trend}</p>}
            {history.length === 0 && <p className="muted">No reviews saved for {emp.name} yet.</p>}
            {[...history].reverse().map((r) => (
              <div key={r.id} className="hist-row">
                <strong>{monthLabel(r.month)}</strong>
                <span className="mini">{DIMENSIONS.map((d) => <ScoreBar key={d.key} value={r[d.key]} />)}</span>
                <p>{r.comment}</p>
              </div>
            ))}
          </section>
        </main>

        <aside className="panel assistant">
          <h2>Ask about your team</h2>
          <p className="muted">Answers come from the reviews saved in Supabase.</p>
          <div className="chips">
            {CHIPS.map((c) => <button key={c} className="chip" onClick={() => runAsk(c)}>{c}</button>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); runAsk(); }}>
            <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask in plain English" aria-label="Question" />
            <button className="btn primary" disabled={busy === 'ask' || !question.trim()}>{busy === 'ask' ? 'Thinking...' : 'Ask'}</button>
          </form>
          {askError && <p className="error" role="alert">{askError}</p>}
          {answer && <p className="ai-box answer" aria-live="polite">{answer}</p>}
        </aside>
      </div>
    </>
  );
}
