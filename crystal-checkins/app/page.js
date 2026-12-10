'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authenticate } from '@/lib/users';
import { saveSession } from '@/lib/session';
import { Mark } from '@/components/ui';

export default function Login() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  function submit(e) {
    e.preventDefault();
    const user = authenticate(username, password);
    if (!user) return setError('Username or password is incorrect.');
    saveSession(user);
    router.push(user.role === 'manager' ? '/manager' : '/employee');
  }

  return (
    <main className="login">
      <form className="login-card" onSubmit={submit}>
        <div className="brand big"><Mark /><span>Crystal Group Check-ins</span></div>
        <p className="muted">Sign in to score this month's reviews or see your own feedback.</p>
        <label>Username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus autoComplete="username" />
        </label>
        <label>Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" type="submit">Sign in</button>
        <div className="hint">
          <strong>Demo accounts</strong>
          <p>Manager: <code>manager</code></p>
          <p>Employee: first name in lowercase, e.g. <code>aarav</code>, <code>diya</code>, <code>kabir</code></p>
          <p>Password for everyone: <code>crystal123</code></p>
        </div>
      </form>
    </main>
  );
}
