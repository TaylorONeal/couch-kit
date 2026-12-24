// What an agent has pushed, kept in a Cloudflare KV namespace bound as BOARD_KV.
// Each field has its own entry, so two agents that update different fields never
// overwrite each other.
import { FIELDS, cleanFeed } from '../board/cards.js';

const entry = (field) => `board:${field}`;

// Everything stored, cleaned again on the way out in case it was edited by hand.
export async function readStore(kv) {
  const found = {};
  await Promise.all(Object.keys(FIELDS).map(async (field) => {
    try {
      const text = await kv.get(entry(field));
      if (text) found[field] = JSON.parse(text);
    } catch { /* one unreadable entry must not hide the rest */ }
  }));
  return cleanFeed(found).data;
}

export async function writeStore(kv, data, clear = []) {
  await Promise.all([
    ...Object.entries(data).map(([field, value]) => kv.put(entry(field), JSON.stringify(value))),
    ...clear.map((field) => kv.delete(entry(field))),
  ]);
}
