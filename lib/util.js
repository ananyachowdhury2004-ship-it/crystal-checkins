export const DIMENSIONS = [
  { key: 'output_quality', label: 'Output quality' },
  { key: 'attendance', label: 'Attendance' },
  { key: 'teamwork', label: 'Teamwork' },
];

export const currentMonth = () => new Date().toISOString().slice(0, 7);

export function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export const avg = (r) => (r.output_quality + r.attendance + r.teamwork) / 3;

export async function callAI(task, payload) {
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ task, payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'The AI request failed. Try again.');
  return data.result;
}
