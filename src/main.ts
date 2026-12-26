/**
 * Telegram for iOS that adds up the prices in a chat. Hold a price, and all the prices light up. Slide the finger over the messages: each price goes down
 * to the input field and is added to the total. Send it like any other message.
 */
import { CHAT } from './chat';
import { H, W, type Feed } from './feed';
import { settled } from './glass';
import { ICONS } from './icons';
import { money, total } from './money';
import { Tracker } from './motion';
import { backButton, chatScreen, el, title } from './screen';
import { Total, type Price } from './total';

if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) document.body.classList.add('apple');
const phone = document.getElementById('phone')!, bare = new URLSearchParams(location.search).has('bare');
const HOLD = 0.3;                                   // s: how long a price is held before the counting starts
let feed: Feed, sum: Total;

async function start() {
  await document.fonts.ready;
  const s = chatScreen(phone);
  feed = s.feed; s.mic.classList.add('mic');
  title(phone); backButton(phone);
  el('island', phone); el('clock', phone, '18:31'); el('system', phone, ICONS.system);
  sum = new Total(feed, s.field, phone);
  listen(); fit(); wake();
  Object.assign(window, { __settled: settled, __money: money, __total: total, __scene: { feed, sum, again, get running() { return running; } }, __ready: true });
}
/** For the loop of the video: the same conversation once more, further down. */
function again() {
  const from = feed.scroll.value;
  feed.veil = { from: feed.items.length, at: from };
  for (const m of CHAT.messages) feed.append(m).born.set(1);
  feed.lift.set(0); feed.scroll.place(from);
  sum.find();
  wake();
}
function send() {
  const text = sum.text;
  if (!text) return;
  const item = feed.append({ who: 'w', mine: true, time: '18:31', minute: 1111, day: 'Today', text });
  sum.launch(item);
  navigator.vibrate?.(8);
}
function frame(dt: number) {
  if (grab?.kind === 'hold') { grab.held += dt; if (grab.held > HOLD) begin(); }
  feed.step(dt); sum.step(dt);
  feed.draw(); sum.draw();
}

// ---------- touch ----------
type Grab = { kind: 'hold' | 'sweep' | 'price' | 'send' | 'tap' | 'scroll'; price?: Price; on: boolean; first: number; before: Map<Price, boolean>; held: number; x: number; y: number; last: number; track: Tracker };
let grab: Grab | undefined;
const local = (e: PointerEvent): [number, number] => { const b = phone.getBoundingClientRect(), k = b.width / W; return [(e.clientX - b.left) / k, (e.clientY - b.top) / k]; };
function begin() {
  const g = grab!;
  g.kind = 'sweep'; g.on = !g.price!.on; g.first = feed.items.indexOf(g.price!.item);
  g.before = new Map(sum.prices.map((p) => [p, p.on]));
  sum.ready.to(1); sum.pick(g.price!, g.on); navigator.vibrate?.(12);
}
/** Everything between the first message and the finger is picked. Go back, and it is given back. */
function sweep(g: Grab, y: number) {
  const here = sum.row(y)[0];
  if (!here) return;
  const to = feed.items.indexOf(here.item), a = Math.min(g.first, to), b = Math.max(g.first, to);
  for (const p of sum.prices) {
    const i = feed.items.indexOf(p.item), on = i >= a && i <= b ? (i === g.first && p !== g.price && a === b ? g.before.get(p)! : g.on) : g.before.get(p)!;
    if (p.on !== on) { sum.pick(p, on); navigator.vibrate?.(6); }
  }
}

function listen() {
  phone.addEventListener('pointerdown', (e) => {
    if (grab) return;
    const [x, y] = local(e), price = y > 112 && y < 800 ? sum.at(x, y) : undefined;
    phone.setPointerCapture(e.pointerId);
    grab = { kind: 'tap', price, on: true, first: 0, before: new Map(), held: 0, x, y, last: y, track: new Tracker() };
    grab.track.reset(y, performance.now());
    if (sum.onSend(x, y)) { grab.kind = 'send'; sum.press(true); } else if (price) grab.kind = sum.picked.length ? 'price' : 'hold'; else if (y > 112 && y < 800) feed.scroll.grab();
    wake();
  });
  phone.addEventListener('pointermove', (e) => {
    const g = grab;
    if (!g) return;
    const [x, y] = local(e);
    g.track.push(y, performance.now());
    if ((g.kind === 'hold' || g.kind === 'price' || g.kind === 'tap') && Math.hypot(x - g.x, y - g.y) > 8) { if (g.kind !== 'tap') feed.scroll.grab(); g.kind = 'scroll'; }
    if (g.kind === 'sweep') sweep(g, y);
    if (g.kind === 'scroll') feed.scroll.drag(g.last - y);
    g.last = y;
    wake();
  });
  const finish = (e: PointerEvent) => {
    const g = grab;
    if (!g) return;
    const [x, y] = local(e);
    grab = undefined;
    if (g.kind === 'send') { sum.press(false); if (sum.onSend(x, y)) send(); }
    // While there is a total in the field, one tap adds a price or takes it back.
    if (g.kind === 'price') { sum.pick(g.price!, !g.price!.on); navigator.vibrate?.(6); if (!sum.picked.length) sum.ready.to(0); }
    if (g.kind === 'sweep' && !sum.picked.length) sum.ready.to(0);
    if (g.kind === 'scroll' || g.kind === 'tap') feed.scroll.release(g.kind === 'scroll' ? -g.track.velocity(performance.now()) : 0);
    wake();
  };
  phone.addEventListener('pointerup', finish);
  phone.addEventListener('pointercancel', finish);
}

// ---------- the loop runs only while something moves ----------
let running = false, last = 0;
function wake() {
  if (running || !sum) return;
  running = true; last = 0;
  requestAnimationFrame(loop);
}
function loop(now: number) {
  frame(last ? Math.min((now - last) / 1000, 1 / 24) : 1 / 60);
  last = now;
  if (grab || sum.text || !feed.resting || !sum.resting) requestAnimationFrame(loop); else running = false;
}

/** On a computer - a phone in a frame, on a phone - the whole screen. */
function fit() {
  const w = innerWidth, h = innerHeight, wide = !bare && w > 520, k = bare ? 1 : wide ? Math.min(1.15, (h - 60) / (H + 24)) : Math.min(w / W, h / H);
  document.body.classList.toggle('framed', wide);
  document.body.classList.toggle('film', bare);          // recording without a graphics card: the blur needs a page to the right of the screen
  phone.style.transform = k === 1 ? '' : `scale(${k})`;
  if (bare) phone.style.cssText = 'left:0;top:0;margin:0';
}
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('resize', () => { fit(); wake(); });
start();
