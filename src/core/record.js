const pad = n => String(n).padStart(2, '0');

export const dateKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function streak(days, today = new Date()) {
  const set = new Set(days);
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  if (!set.has(dateKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(dateKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
