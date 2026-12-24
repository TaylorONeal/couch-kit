// Turns National Weather Service alerts into the few words a TV needs.
// Format: https://www.weather.gov/documentation/services-web-alerts
import { cleanText } from '../board/cards.js';

// The first sentences that fit, so a line never stops in the middle of one.
export function firstSentences(value, max) {
  const all = cleanText(value, 4000).replace(/\.{3,}/g, ', ').replace(/^[,\s]+/, '');
  const parts = all.match(/.+?[.!?](?=\s|$)|.+$/g) || [];
  let out = '';
  for (const p of parts) {
    const next = `${out} ${p.trim()}`.trim();
    if (next.length > max) break;
    out = next;
  }
  if (out || !all) return out;
  return `${all.slice(0, max - 3).replace(/\s+\S*$/, '')}...`;
}

// Descriptions come in labeled parts: "* WHAT...", "* IMPACTS..." or, for storms, "HAZARD..." and "IMPACT...".
function part(description, names) {
  const m = new RegExp(`(?:^|\\n)\\s*\\*?\\s*(?:${names})\\.{3}([\\s\\S]*?)(?=\\n\\s*\\n|\\n\\s*\\*|\\n\\s*[A-Z][A-Z ]+\\.{3}|$)`).exec(description);
  return m ? m[1] : '';
}

// An update to an alert gets a new id. Its tracking number (office, type, number)
// stays the same, so something you dismissed does not come back with every update.
function stableId(p) {
  const m = /\/[A-Z]\.[A-Z]{3}\.([A-Z]{4}\.[A-Z]{2}\.[A-Z]\.\d{4})\./.exec(p.parameters?.VTEC?.[0] || '');
  const year = String(p.effective || p.sent || '').slice(0, 4);
  return m ? `${m[1]}.${year}` : cleanText(p.id, 160);
}

const moment = (v) => { const ms = Date.parse(v || ''); return Number.isNaN(ms) ? '' : new Date(ms).toISOString(); };

// One alert, or null for tests, cancellations and minor notices.
export function readAlert(p) {
  if (!p || p.status !== 'Actual' || p.messageType === 'Cancel') return null;
  if (!['Extreme', 'Severe', 'Moderate'].includes(p.severity)) return null;
  const event = cleanText(p.event, 60);
  const id = stableId(p);
  if (!event || !id) return null;
  const description = String(p.description || '').replace(/\r/g, '').slice(0, 8000);
  const what = part(description, 'WHAT|HAZARD');
  const impact = part(description, 'IMPACTS?');
  return {
    id,
    event,
    urgent: p.severity !== 'Moderate' && /(Warning|Emergency)$/.test(event),
    expect: [firstSentences(what || (impact ? '' : description), 170), firstSentences(impact, 130)].filter(Boolean).join(' '),
    action: firstSentences(p.instruction, 240),
    starts: moment(p.onset || p.effective),
    ends: moment(p.ends),
    expires: moment(p.expires),
  };
}

// One answer for several places. An alert that covers two of them is listed once.
export function gather(answers) {
  const byId = new Map();
  answers.forEach((body, i) => {
    for (const f of Array.isArray(body?.features) ? body.features : []) {
      const alert = readAlert(f?.properties);
      if (!alert) continue;
      const known = byId.get(alert.id);
      if (!known) byId.set(alert.id, { ...alert, at: [i] });
      else if (!known.at.includes(i)) known.at.push(i);
    }
  });
  return [...byId.values()].slice(0, 12);
}
