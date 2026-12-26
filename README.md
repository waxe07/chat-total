# Chat total: slide over the prices, and the sum is in the field

Hold a price in a chat, and all the prices light up. Slide the finger over the messages.
Every price goes down to the input field and is added to the total.

[![Prices from messages are added up in the input field](Media/preview.jpg)](Media/demo.mp4)

* [Media/demo.mp4](Media/demo.mp4): the concept (1080×1080, 60 fps, loops)
* [Media/calm.mp4](Media/calm.mp4): the same story with an almost still camera
* [Media/interface.mp4](Media/interface.mp4): a plain screen recording, without the 3D phone

## Why

A trip, a dinner, a renovation: everybody writes what they paid, and then somebody opens the calculator and copies the numbers one by one.

* **Hold a price.** The prices in the chat light up.
* **Slide** over the messages. Each one is counted once, there is no need to aim at the number. Go back, and it is taken out.
* **Tap** a price later to add it or to take it back.
* **Send** the total like any other message, or type more after it.

Only numbers with a currency count. Time, phone and house numbers are left alone. Different currencies are never mixed: "$156 + €20".

## Try it

Download [prototype.html](prototype.html) and open it in a browser, on a computer or on a phone. One file, works offline.

Build it yourself (Node 18+):

```sh
npm install
node build.mjs      # dist/chat-total.html
```

## Status

This is a **working standalone prototype** in TypeScript: every gesture and animation in the videos runs from this code.
It is not wired into a Telegram client yet, that would be the next step.

The search for prices, the counting and the gesture are live. The rules are in `src/money.ts`.

## How it could plug into Telegram iOS

The prototype follows the metrics and behaviour of the official sources (`4334a025cfdf`, 30 Nov 2026).

| Step | What is already there |
|---|---|
| Finding prices | The app already finds links, phone numbers and bank cards in a text, a price is one more kind |
| Sliding over messages | The same movement selects several messages now |
| The total | Ordinary text in `ChatTextInputPanelNode` |

**What is open.** Prices without a currency ("taxi was 38") could be offered when the chat already has a currency. Prices written on a photo of a receipt.
Halving the total for two people is one more button.

## Repository

| Path | What |
|---|---|
| `src/money.ts` | Finds prices and adds them up |
| `src/total.ts` | Lit prices, the way down to the field, rolling digits |
| `src/main.ts` | Gestures |
| `src/feed.ts`, `src/screen.ts` | Chat history, title bar, input field |
| `src/motion.ts` | Exact springs, finger velocity, scrolling with inertia |
| `src/glass.ts`, `src/liquid.ts` | The glass of the buttons |
| `src/chat.ts` | The conversation in the prototype |

## Good to know

* No libraries. The render loop sleeps when nothing moves.
* The conversation and the people are made up. The authors of the photos are in [PHOTOS.md](PHOTOS.md).
* The bubble shape is ported from Telegram iOS, the icons and the chat pattern come from its resources, so the code is under
  [GPL-2.0](LICENSE).

Concept and design: [@waxe07](https://t.me/waxe07)
