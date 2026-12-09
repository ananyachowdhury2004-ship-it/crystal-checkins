'use client';
import { useRouter } from 'next/navigation';
import { clearSession } from '@/lib/session';

export function Mark() {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      <polygon points="13,1 24,9 20,25 6,25 2,9" fill="#0F7F8A" />
      <polygon points="13,1 24,9 13,13" fill="#7CD0D6" />
      <polygon points="13,13 20,25 6,25" fill="#0A5E67" />
    </svg>
  );
}

export function Header({ user }) {
  const router = useRouter();
  return (
    <header className="topbar">
      <div className="brand"><Mark /><span>Crystal Group Check-ins</span></div>
      <div className="who">
        <span>{user.name} <span className="muted">({user.role})</span></span>
        <button className="btn ghost" onClick={() => { clearSession(); router.replace('/'); }}>Sign out</button>
      </div>
    </header>
  );
}

export function ScoreBar({ value }) {
  return (
    <span className="bar" role="img" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <i key={i} className={i <= value ? (value <= 2 ? 'on low' : 'on') : ''} />
      ))}
    </span>
  );
}

export function ScorePicker({ label, value, onChange }) {
  return (
    <div className="picker" role="radiogroup" aria-label={label}>
      <span className="picker-label">{label}</span>
      <div className="picker-btns">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n} type="button" role="radio" aria-checked={value === n}
            className={value === n ? 'sel' : ''} onClick={() => onChange(n)}
          >{n}</button>
        ))}
      </div>
    </div>
  );
}
