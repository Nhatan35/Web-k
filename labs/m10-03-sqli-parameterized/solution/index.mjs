export const FAKE_USERS = [
  { id: 1, email: 'admin@bank.vn', password: 'SuperSecret#2026', role: 'ADMIN' },
  { id: 2, email: 'an@gmail.com', password: '123456', role: 'USER' },
];

export function loginUnsafe(users, email, password) {
  const sql = `SELECT * FROM users WHERE email = '${email}' AND password = '${password}'`;
  // Simulate SQL parser fooled by tautology or comment truncation
  if (/('\s*or\s*'1'\s*=\s*'1'|'\s*--)/i.test(email)) {
    return { sql, user: users[0], bypassed: true };
  }
  const user = users.find((u) => u.email === email && u.password === password) || null;
  return { sql, user, bypassed: false };
}

export function loginParameterized(users, email, password) {
  const sql = 'SELECT * FROM users WHERE email = $1 AND password = $2';
  const params = [String(email), String(password)];
  // Engine binds values literally as data, never as SQL grammar
  const user = users.find((u) => u.email === params[0] && u.password === params[1]) || null;
  return { sql, params, user, bypassed: false };
}
