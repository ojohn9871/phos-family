import crypto from 'node:crypto';
import { put, list } from '@vercel/blob';
import { currentUser } from '../lib/auth.js';

// Unguessable storage name: prayer requests are private. Only logged-in
// admins can read them through this API; the public can only submit.
const suffix = crypto
  .createHmac('sha256', process.env.ADMIN_SECRET || 'phos')
  .update('prayer-requests')
  .digest('hex')
  .slice(0, 24);
const PATHNAME = `prayer-requests-${suffix}.json`;

const CATEGORIES = new Set([
  'General',
  'Family',
  'Health',
  'Work / Career',
  'Finances',
  'Relationship / Marriage',
  'Spiritual growth',
  'Thanksgiving',
  'Other',
]);

function clean(value, max = 300) {
  return String(value ?? '').replace(/\u0000/g, '').trim().slice(0, max);
}

function sanitizeRequest(input) {
  const status = input?.status === 'prayed' ? 'prayed' : 'new';
  return {
    id: clean(input?.id, 80),
    createdAt: clean(input?.createdAt, 40),
    name: clean(input?.name, 80),
    phone: clean(input?.phone, 40),
    category: CATEGORIES.has(input?.category) ? input.category : 'General',
    request: clean(input?.request, 2000),
    share: input?.share === 'anonymous' ? 'anonymous' : 'admins',
    status,
    prayedAt: status === 'prayed' ? clean(input?.prayedAt, 40) : '',
    prayedBy: status === 'prayed' ? clean(input?.prayedBy, 80) : '',
  };
}

function sanitizeData(input) {
  const requests = Array.isArray(input?.requests) ? input.requests.slice(0, 1000) : [];
  const rate = {};
  if (input?.rate && typeof input.rate === 'object') {
    for (const [key, values] of Object.entries(input.rate).slice(0, 500)) {
      if (Array.isArray(values)) {
        rate[clean(key, 80)] = values
          .map((value) => Number(value))
          .filter((value) => Number.isFinite(value))
          .slice(-10);
      }
    }
  }
  return {
    requests: requests.map(sanitizeRequest).filter((item) => item.id && item.request),
    rate,
  };
}

async function readData() {
  const { blobs } = await list({ prefix: PATHNAME, limit: 1 });
  if (!blobs.length) return { requests: [], rate: {} };
  const response = await fetch(blobs[0].url, { cache: 'no-store' });
  if (!response.ok) return { requests: [], rate: {} };
  return sanitizeData(await response.json());
}

async function saveData(data) {
  await put(PATHNAME, JSON.stringify(sanitizeData(data), null, 2), {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 0,
  });
}

function clientFingerprint(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const ip = forwarded || req.socket?.remoteAddress || 'unknown';
  return crypto
    .createHmac('sha256', process.env.ADMIN_SECRET || 'phos')
    .update(`prayer-ip:${ip}`)
    .digest('hex')
    .slice(0, 32);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  // Public submission. Reading and managing requests below requires admin login.
  if (req.method === 'POST') {
    try {
      const body = req.body || {};
      // Honeypot: real visitors never fill this hidden field.
      if (clean(body.website, 100)) {
        return res.status(200).json({ ok: true });
      }

      const request = clean(body.request, 2000);
      if (request.length < 10) {
        return res.status(400).json({ error: 'Please write a little more about your prayer request.' });
      }

      const data = await readData();
      if (data.requests.length >= 1000) {
        return res.status(503).json({ error: 'The prayer inbox is full right now. Please reach the family on WhatsApp.' });
      }

      const now = Date.now();
      const fingerprint = clientFingerprint(req);
      const recent = (data.rate[fingerprint] || []).filter((time) => now - time < 60 * 60 * 1000);
      if (recent.length >= 5) {
        return res.status(429).json({ error: 'You have sent several requests recently. Please wait a little before sending another.' });
      }

      const name = clean(body.name, 80);
      const phone = clean(body.phone, 40);
      const duplicate = data.requests.some((item) => {
        const created = Date.parse(item.createdAt);
        return Number.isFinite(created)
          && now - created < 10 * 60 * 1000
          && item.request.toLowerCase() === request.toLowerCase()
          && item.name.toLowerCase() === name.toLowerCase()
          && item.phone === phone;
      });
      if (duplicate) {
        return res.status(200).json({ ok: true, duplicate: true });
      }

      const item = sanitizeRequest({
        id: crypto.randomUUID(),
        createdAt: new Date(now).toISOString(),
        name,
        phone,
        category: clean(body.category, 40),
        request,
        share: body.share === 'anonymous' ? 'anonymous' : 'admins',
        status: 'new',
      });
      data.requests.unshift(item);
      data.rate[fingerprint] = [...recent, now];
      await saveData(data);
      return res.status(201).json({ ok: true });
    } catch {
      return res.status(500).json({ error: 'Your request could not be sent. Please try again.' });
    }
  }

  const user = currentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Please log in first.' });
  }

  try {
    const data = await readData();

    if (req.method === 'GET') {
      const requests = [...data.requests].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      return res.status(200).json({
        requests,
        counts: {
          total: requests.length,
          new: requests.filter((item) => item.status === 'new').length,
          prayed: requests.filter((item) => item.status === 'prayed').length,
        },
      });
    }

    if (req.method === 'PATCH') {
      const id = clean(req.body?.id, 80);
      const status = req.body?.status === 'prayed' ? 'prayed' : 'new';
      const item = data.requests.find((entry) => entry.id === id);
      if (!item) return res.status(404).json({ error: 'Prayer request not found.' });
      item.status = status;
      item.prayedAt = status === 'prayed' ? new Date().toISOString() : '';
      item.prayedBy = status === 'prayed' ? user : '';
      await saveData(data);
      return res.status(200).json({ ok: true, request: item });
    }

    if (req.method === 'DELETE') {
      const id = clean(req.body?.id, 80);
      const before = data.requests.length;
      data.requests = data.requests.filter((entry) => entry.id !== id);
      if (data.requests.length === before) {
        return res.status(404).json({ error: 'Prayer request not found.' });
      }
      await saveData(data);
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch {
    return res.status(500).json({ error: 'Could not load prayer requests. Please try again.' });
  }
}
