import crypto from 'node:crypto';
import { put, list } from '@vercel/blob';
import { currentUser } from '../lib/auth.js';

// Unguessable storage name: birthdays are private family information.
const suffix = crypto
  .createHmac('sha256', process.env.ADMIN_SECRET || 'phos')
  .update('birthdays')
  .digest('hex')
  .slice(0, 24);
const PATHNAME = `birthdays-${suffix}.json`;

function clean(value, max = 120) {
  return String(value ?? '').trim().slice(0, max);
}

function sanitize(input) {
  const people = Array.isArray(input?.people) ? input.people.slice(0, 1000) : [];
  return {
    people: people
      .map((person) => ({
        name: clean(person?.name, 80),
        month: Math.min(12, Math.max(1, parseInt(person?.month, 10) || 0)),
        day: Math.min(31, Math.max(1, parseInt(person?.day, 10) || 0)),
        year: person?.year ? Math.min(2100, Math.max(1900, parseInt(person.year, 10) || 0)) || null : null,
        phone: clean(person?.phone, 60),
      }))
      .filter((person) => person.name && person.month >= 1 && person.day >= 1),
  };
}

async function readBirthdays() {
  const { blobs } = await list({ prefix: PATHNAME, limit: 1 });
  if (!blobs.length) return { people: [] };
  const response = await fetch(blobs[0].url, { cache: 'no-store' });
  if (!response.ok) return { people: [] };
  return sanitize(await response.json());
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const user = currentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Please log in first.' });
  }
  if (req.method === 'GET') {
    try {
      return res.status(200).json(await readBirthdays());
    } catch {
      return res.status(200).json({ people: [] });
    }
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  try {
    const data = sanitize(req.body);
    await put(PATHNAME, JSON.stringify(data, null, 2), {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 0,
    });
    return res.status(200).json({ ok: true, updatedBy: user, ...data });
  } catch {
    return res.status(500).json({ error: 'Could not save. Please try again.' });
  }
}
