import { checkLogin, sessionCookie, clearCookie, currentUser } from '../lib/auth.js';

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const user = currentUser(req);
    return res.status(200).json({ user });
  }
  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', clearCookie());
    return res.status(200).json({ ok: true });
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const { username, password } = req.body || {};
  if (!username || !password || !checkLogin(String(username).trim().toLowerCase(), String(password))) {
    return res.status(401).json({ error: 'Wrong username or password.' });
  }
  const user = String(username).trim().toLowerCase();
  res.setHeader('Set-Cookie', sessionCookie(user));
  return res.status(200).json({ ok: true, user });
}
