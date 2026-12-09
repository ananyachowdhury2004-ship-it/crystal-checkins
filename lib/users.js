// Hardcoded users for the prototype (no auth system).
export const MANAGER = { id: 'm1', name: 'Priya Nair', username: 'manager', password: 'crystal123', role: 'manager' };

const NAMES = [
  'Aarav Mehta', 'Diya Sharma', 'Kabir Singh', 'Ananya Roy', 'Rohan Das',
  'Ishita Ghosh', 'Vikram Rao', 'Meera Iyer', 'Arjun Nair', 'Sneha Patil',
  'Rahul Verma', 'Tanvi Joshi', 'Sameer Khan', 'Nisha Gupta', 'Dev Malhotra',
  'Pooja Bose', 'Karan Shah', 'Riya Sen', 'Yash Kapoor', 'Zoya Ali',
];

export const EMPLOYEES = NAMES.map((name, i) => ({
  id: `e${i + 1}`,
  name,
  username: name.split(' ')[0].toLowerCase(),
  password: 'crystal123',
  role: 'employee',
}));

export function authenticate(username, password) {
  const u = [MANAGER, ...EMPLOYEES].find(
    (x) => x.username === username.trim().toLowerCase() && x.password === password
  );
  return u ? { id: u.id, name: u.name, role: u.role } : null;
}
