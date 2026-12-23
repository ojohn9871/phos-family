import { put, list } from '@vercel/blob';
import { currentUser } from '../lib/auth.js';

const PATHNAME = 'content.json';

export const DEFAULTS = {
  announcement: { enabled: false, text: '', link: '' },
  latestTeaching: {
    week: 'Week 76',
    title: 'The Spirit of Prayer',
    series: 'THE HOLY SPIRIT',
    link: 'https://t.me/+y9ARYKvJJGAwN2I0',
  },
  prayerStretch: { dateText: '', note: '' },
  loveCulture: { dateText: 'Every February', note: '' },
  events: [],
};

function clean(value, max = 300) {
  return String(value ?? '').trim().slice(0, max);
}

function cleanLink(value) {
  const link = clean(value, 500);
  return /^https?:\/\//i.test(link) ? link : '';
}

function sanitize(input) {
  const data = input || {};
  const events = Array.isArray(data.events) ? data.events.slice(0, 12) : [];
  return {
    announcement: {
      enabled: Boolean(data.announcement?.enabled),
      text: clean(data.announcement?.text, 200),
      link: cleanLink(data.announcement?.link),
    },
    latestTeaching: {
      week: clean(data.latestTeaching?.week, 40) || DEFAULTS.latestTeaching.week,
      title: clean(data.latestTeaching?.title, 120) || DEFAULTS.latestTeaching.title,
      series: clean(data.latestTeaching?.series, 80),
      link: cleanLink(data.latestTeaching?.link) || DEFAULTS.latestTeaching.link,
    },
    prayerStretch: {
      dateText: clean(data.prayerStretch?.dateText, 120),
      note: clean(data.prayerStretch?.note, 300),
    },
    loveCulture: {
      dateText: clean(data.loveCulture?.dateText, 120) || 'Every February',
      note: clean(data.loveCulture?.note, 300),
    },
    events: events
      .map((e) => ({
        date: clean(e?.date, 60),
        title: clean(e?.title, 120),
        detail: clean(e?.detail, 300),
      }))
      .filter((e) => e.title),
  };
}

async function readContent() {
  const { blobs } = await list({ prefix: PATHNAME, limit: 1 });
  if (!blobs.length) return DEFAULTS;
  const response = await fetch(blobs[0].url, { cache: 'no-store' });
  if (!response.ok) return DEFAULTS;
  return sanitize(await response.json());
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    try {
      return res.status(200).json(await readContent());
    } catch {
      return res.status(200).json(DEFAULTS);
    }
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const user = currentUser(req);
  if (!user) {
    return res.status(401).json({ error: 'Please log in first.' });
  }
  try {
    const content = sanitize(req.body);
    await put(PATHNAME, JSON.stringify(content, null, 2), {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 0,
    });
    return res.status(200).json({ ok: true, updatedBy: user, content });
  } catch (error) {
    return res.status(500).json({ error: 'Could not save. Please try again.' });
  }
}
