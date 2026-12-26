/** Finds sums of money in a text. Only numbers with a currency count: time, phone and house numbers are left alone. */
export type Money = { start: number; end: number; value: number; sign: string };

const SIGN = '[$€£¥₽₴₸₺₹]', NUMBER = '\\d{1,3}(?:[ ,.\\u00a0]\\d{3})*(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?';
const CODES: Record<string, string> = { usd: '$', eur: '€', gbp: '£', rub: '₽' };
const FIND = new RegExp(`(${SIGN})\\s?(${NUMBER})|(${NUMBER})\\s?(${SIGN}|(?:usd|eur|gbp|rub)\\b)`, 'gi');

export function money(text: string): Money[] {
  return [...text.matchAll(FIND)].map((m) => {
    const raw = (m[2] ?? m[3]).replace(/[ \u00a0]/g, ''), cents = /[.,](\d{1,2})$/.exec(raw), whole = (cents ? raw.slice(0, -cents[0].length) : raw).replace(/[.,]/g, '');
    const mark = (m[1] ?? m[4]).toLowerCase();
    return { start: m.index, end: m.index + m[0].length, value: Number(whole) + (cents ? Number(cents[1].padEnd(2, '0')) / 100 : 0), sign: CODES[mark] ?? mark };
  });
}
/** One line for the input field. Different currencies are never mixed. */
export function total(list: Money[]) {
  const sums = new Map<string, number>();
  for (const m of list) sums.set(m.sign, (sums.get(m.sign) ?? 0) + Math.round(m.value * 100));
  return [...sums].filter(([, v]) => v).map(([sign, v]) => sign + (v % 100 ? (v / 100).toFixed(2) : String(v / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')).join(' + ');
}
