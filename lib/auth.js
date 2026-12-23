import crypto from 'node:crypto';

const COOKIE = 'phos_admin';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret() {
  return process.env.ADMIN_SECRET || '';
}

function users() {
  try {
    return JSON.parse(process.env.ADMIN_USERS || '{}');
  } catch {
    return {};
  }
}

function sign(value) {
  return crypto.createHmac('sha256', secret()).update(value).digest('base64url');
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export function checkLogin(username, password) {
  const all = users();
  const expected = all[username];
  if (!expected || !secret()) return false;
  return safeEqual(password, expected);
}

export function sessionCookie(username) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `${username}.${exp}`;
  const token = `${payload}.${sign(payload)}`;
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${MAX_AGE}`;
}

export function clearCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

export function currentUser(req) {
  const header = req.headers.cookie || '';
  const match = header.split(';').map((s) => s.trim()).find((s) => s.startsWith(`${COOKIE}=`));
  if (!match || !secret()) return null;
  const token = match.slice(COOKIE.length + 1);
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [username, exp, signature] = parts;
  if (!safeEqual(signature, sign(`${username}.${exp}`))) return null;
  if (Number(exp) < Math.floor(Date.now() / 1000)) return null;
  if (!users()[username]) return null;
  return username;
}
