/**
 * Prices in the messages and their total in the input field. A price that is picked goes down to the field as a chip, and the total grows when it lands.
 */
import type { Feed, Item } from './feed';
import { bubblePath } from './feed';
import { clamp, lerp, part, smooth, Spring } from './motion';
import { money, total, type Money } from './money';
import { el } from './screen';

export type Price = { item: Item; m: Money; node: HTMLElement; mark: HTMLElement; on: boolean; glow: Spring; w: number };
type Flight = { price: Price; node: HTMLElement; p: Spring; back: boolean; from: { x: number; y: number } };
type Digit = { node: HTMLElement; strip?: HTMLElement; ch: string; x: Spring; y: Spring; a: Spring; w: number; gone: boolean; place: number };
type Ship = { p: Spring; item: Item; node: HTMLElement; text: HTMLElement; w: number };
const FIELD = { x: 72, y: 806, w: 258, h: 40, text: 85 }, TALL = 24, PAD = 4;
const ARROW = '<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M10 16.500v-13M4.500 8.700L10 3.300l5.500 5.400"/></svg>';
const COLUMN = [...'0123456789'].map((d) => `<b>${d}</b>`).join('');

export class Total {
  prices: Price[] = [];
  /** 1 - the prices of the chat are lit and wait for the finger. */
  readonly ready = new Spring(0, { stiffness: 300, damping: 30 });
  private flights: Flight[] = [];
  private landed: Price[] = [];
  private digits: Digit[] = [];
  private word: HTMLElement;
  private line: HTMLElement;
  private caret: HTMLElement;
  readonly send: HTMLElement;
  private full = new Spring(0, { stiffness: 420, damping: 32 });
  private push = new Spring(0, { stiffness: 700, damping: 40 });
  private bump = new Spring(0, { stiffness: 520, damping: 20 });
  private ship?: Ship;
  private age = 0;
  private sizes: Record<string, number> = {};
  private lead = 46;                                    // width of the word before the number

  constructor(private feed: Feed, private field: HTMLElement, private phone: HTMLElement) {
    this.line = el('sum', field); this.word = el('', this.line, 'Total'); this.caret = el('caret', field);
    this.send = el('sender', field, `<i>${ARROW}</i>`);
    for (const c of '0123456789$€£¥₽₴₸₺₹,.+ ') { const n = el('digit', this.line); n.textContent = c === ' ' ? '\u00a0' : c; this.sizes[c] = n.getBoundingClientRect().width / this.scale; n.remove(); }
    this.lead = this.word.getBoundingClientRect().width / this.scale + 4.4;
    this.find(); this.draw();
  }
  private get scale() { return this.phone.getBoundingClientRect().width / 402 || 1; }
  /** Prices in the messages that are not looked through yet. */
  find() {
    for (const item of this.feed.items) {
      if (!item.text || this.prices.some((p) => p.item === item)) continue;
      const list = money(item.m.text!);
      if (!list.length) continue;
      const span = item.text.firstElementChild!, text = item.m.text!; let at = 0; span.textContent = '';
      for (const m of list) {
        span.append(text.slice(at, m.start)); const node = document.createElement('b'); node.className = 'price'; node.textContent = text.slice(m.start, m.end); span.append(node); at = m.end;
        const mark = el('mark', item.node); item.node.insertBefore(mark, item.text);
        this.prices.push({ item, m, node, mark, on: false, glow: new Spring(0, { stiffness: 340, damping: 26 }), w: 0 });
      }
      span.append(text.slice(at));
    }
    for (const p of this.prices) p.w ||= p.node.offsetWidth;
  }
  get picked() { return this.prices.filter((p) => p.on); }
  get text() { const t = total(this.landed.map((p) => p.m)); return t ? `Total ${t}` : ''; }
  get resting() { return !this.ship && !this.flights.length && [this.ready, this.full, this.push, this.bump].every((s) => s.resting) && this.prices.every((p) => p.glow.resting) && this.digits.every((d) => !d.gone && d.x.resting && d.y.resting && d.a.resting); }

  private place(p: Price) { const t = p.item.text!; return { x: p.item.x + t.offsetLeft + p.node.offsetLeft - PAD, y: this.feed.screenY(p.item.y) + t.offsetTop + p.node.offsetTop - 0.5 }; }
  /** A price exactly under the finger. */
  at(x: number, y: number) { return this.prices.find((p) => { const b = this.place(p); return x > b.x - 14 && x < b.x + p.w + 22 && y > b.y - 9 && y < b.y + TALL + 9; }); }
  /** The message with a price on this height: while the finger slides, it does not have to aim. */
  row(y: number) { return this.prices.filter((p) => { const a = this.feed.screenY(p.item.y); return y > a - 3 && y < a + p.item.h + 3; }); }
  onSend(x: number, y: number) { return this.text !== '' && x > 330 && x < 384 && y > 800 && y < 852; }
  press(on: boolean) { this.push.to(on ? 1 : 0); }

  pick(p: Price, on: boolean) {
    if (p.on === on || this.ship) return;
    p.on = on; p.glow.to(on ? 1 : 0);
    const b = this.place(p), node = el('chip fly', this.phone); node.textContent = p.node.textContent;
    if (!on && this.landed.includes(p)) { this.landed = this.landed.filter((q) => q !== p); this.show(); }
    const s = new Spring(0, on ? { stiffness: 120, damping: 20 } : { stiffness: 190, damping: 27 }); s.to(1);
    this.flights = this.flights.filter((f) => { if (f.price === p) f.node.remove(); return f.price !== p; });
    this.flights.push({ price: p, node, p: s, back: !on, from: on ? { x: b.x, y: b.y } : { x: this.end(), y: FIELD.y + 8 } });
  }
  clear() { for (const p of this.prices) if (p.on) this.pick(p, false); }
  private end() { return FIELD.text + this.lead + this.digits.filter((d) => !d.gone).reduce((s, d) => s + d.w, 0) * 0.5; }

  /** Digits roll to the new number, the ones that are not needed any more fade. */
  private show() {
    const text = total(this.landed.map((p) => p.m)), chars = [...text], old = this.digits.filter((d) => !d.gone), next: Digit[] = [];
    this.full.to(text ? 1 : 0); this.age = 0;
    if (!text) { for (const d of old) { d.gone = true; d.a.to(0); } return; }
    chars.forEach((ch, i) => {
      const place = chars.length - i, digit = /\d/.test(ch), have = old.find((d) => d.place === place && !!d.strip === digit && (digit || d.ch === ch) && !next.includes(d));
      const x = chars.slice(0, i).reduce((s, c) => s + this.sizes[c], 0);
      if (have) { have.ch = ch; have.w = this.sizes[ch]; have.x.to(x); if (digit) have.y.to(Number(ch)); next.push(have); return; }
      const node = el('digit', this.line), s = (v: number, a: number, b: number, unit = 1) => { const q = new Spring(v, { stiffness: a, damping: b }); q.unit = unit; return q; };
      const d: Digit = { node, ch, x: s(x + (old.length ? -6 : 0), 260, 27, 20), y: s(digit ? Number(ch) - (old.length ? 0 : Math.min(3, Number(ch))) : 0, 130, 20), a: s(0, 300, 30), w: this.sizes[ch], gone: false, place };
      if (digit) { d.strip = el('strip', node, COLUMN); d.y.to(Number(ch)); } else node.textContent = ch === ' ' ? '\u00a0' : ch;
      d.x.to(x); d.a.to(1); next.push(d);
    });
    for (const d of old) if (!next.includes(d)) { d.gone = true; d.a.to(0); }
    this.digits = [...next, ...this.digits.filter((d) => d.gone)];
  }
  /** After the message is sent the field is empty and nothing is lit. */
  launch(item: Item) {
    const w = this.width(), node = el('ship', this.phone, '<div></div>'), text = el('word', this.phone); text.textContent = this.text;
    this.ship = { p: new Spring(0, { stiffness: 190, damping: 25 }), item, node, text, w };
    this.ship.p.to(1); item.born.set(1); item.node.style.visibility = 'hidden';
    for (const p of this.prices) { p.on = false; p.glow.to(0); }
    this.landed = []; for (const d of this.digits) d.node.remove(); this.digits = []; this.full.to(0); this.full.value = 0.2; this.ready.to(0); this.age = 0;
  }
  private width() { return this.lead + this.digits.filter((d) => !d.gone).reduce((s, d) => s + d.w, 0); }

  step(dt: number) {
    this.age += dt;
    for (const s of [this.ready, this.full, this.push, this.bump]) s.step(dt);
    for (const p of this.prices) p.glow.step(dt);
    for (const f of this.flights) {
      f.p.step(dt);
      if (!f.back && f.p.value > 0.86 && !this.landed.includes(f.price)) { this.landed.push(f.price); this.show(); this.bump.velocity += 5; navigator.vibrate?.(5); }
    }
    this.flights = this.flights.filter((f) => { const done = f.p.value > 0.985; if (done) f.node.remove(); return !done; });
    for (const d of this.digits) { d.x.step(dt); d.y.step(dt); d.a.step(dt); }
    this.digits = this.digits.filter((d) => { const dead = d.gone && d.a.value < 0.02; if (dead) d.node.remove(); return !dead; });
    const s = this.ship;
    if (s) { s.p.step(dt); if (s.p.resting) { s.item.node.style.visibility = ''; s.node.remove(); s.text.remove(); this.ship = undefined; } }
  }
  draw() {
    const r = clamp(this.ready.value), f = clamp(this.full.value, 0, 1.08), hint = this.field.querySelector<HTMLElement>('.hint')!, mic = this.field.querySelector<HTMLElement>('.mic')!;
    for (const p of this.prices) {
      const g = Math.max(0, p.glow.value), t = p.item.text!, mine = p.item.m.mine, faint = r * (1 - clamp(g));
      p.mark.style.width = `${p.w + PAD * 2}px`;
      p.mark.style.transform = `translate(${t.offsetLeft + p.node.offsetLeft - PAD}px,${(t.offsetTop + p.node.offsetTop - 0.5).toFixed(2)}px) scale(${(0.92 + 0.08 * Math.max(r, g)).toFixed(4)})`;
      const c = mine ? `rgba(255,255,255,${(0.14 * faint + 0.3 * g).toFixed(3)})` : `rgba(${[0, 1, 2].map((i) => Math.round(lerp(255, [139, 77, 255][i], clamp(g)))).join(',')},${(0.13 * faint + g).toFixed(3)})`;
      p.mark.style.background = c; p.mark.style.visibility = r < 0.004 && g < 0.004 ? 'hidden' : '';
    }
    for (const q of this.flights) {
      const b = this.place(q.price), a = q.back ? q.from : b, z = q.back ? b : { x: this.end(), y: FIELD.y + 8 }, p = q.p.value, k = clamp(p), v = clamp(Math.abs(q.p.velocity) / 9);
      q.node.style.transform = `translate(${lerp(a.x, z.x, p).toFixed(2)}px,${lerp(a.y, z.y, p).toFixed(2)}px) scale(${((1 - 0.05 * v) * lerp(1, q.back ? 1 : 0.86, smooth(part(k, 0.6, 1)))).toFixed(4)},${((1 + 0.14 * v) * lerp(1, q.back ? 1 : 0.86, smooth(part(k, 0.6, 1)))).toFixed(4)})`;
      q.node.style.opacity = String(q.back ? smooth(part(k, 0, 0.2)) * (1 - smooth(part(k, 0.6, 1))) : 1 - smooth(part(k, 0.84, 0.98)));
    }
    hint.style.opacity = String(clamp(1 - f * 1.6)); mic.style.opacity = String(clamp(1 - f * 1.6));
    this.line.style.transform = `translate(${FIELD.text}px,${FIELD.y}px) scale(${(1 + 0.05 * this.bump.value).toFixed(4)})`; this.word.style.opacity = String(clamp(f * 1.4 - 0.4));
    for (const d of this.digits) { d.node.style.transform = `translateX(${(this.lead + d.x.value).toFixed(2)}px)`; d.node.style.opacity = String(clamp(d.a.value)); if (d.strip) d.strip.style.transform = `translateY(${(-d.y.value * 40).toFixed(2)}px)`; }
    this.caret.style.transform = `translate(${(FIELD.text + this.width() + 1.5).toFixed(1)}px,${FIELD.y + 9}px)`;
    this.caret.style.opacity = String((this.landed.length && !this.flights.length ? 1 : 0) * (this.age < 0.5 ? 1 : 1 - smooth(part(this.age % 1.06, 0.5, 0.62)) + smooth(part(this.age % 1.06, 0.94, 1.06))));
    this.send.style.transform = `translate(336px,806px) scale(${(lerp(0.4, 1, f) * (1 - 0.1 * this.push.value)).toFixed(4)})`; this.send.style.opacity = String(clamp(f * 1.6)); this.send.style.visibility = f < 0.01 ? 'hidden' : '';
    const s = this.ship;
    if (s) {
      const q = s.p.value, k = clamp(q), it = s.item, y1 = this.feed.screenY(it.y), x = lerp(FIELD.x, it.x, q), y = lerp(FIELD.y, y1, q), w = lerp(FIELD.w, it.w, q), h = lerp(FIELD.h, it.h, q);
      s.node.style.clipPath = `path("${bubblePath(x, y, w, h, [16, 16, 16, 16], true, true)}")`; (s.node.firstElementChild as HTMLElement).style.opacity = String(1 - smooth(part(k, 0, 0.45)));
      s.text.style.transform = `translate(${lerp(FIELD.text, it.x + 11, q).toFixed(2)}px,${lerp(FIELD.y + 8.8, y1 + 5.5, q).toFixed(2)}px)`;
    }
  }
}
