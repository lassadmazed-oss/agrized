// The showcase, measured against the owner's drawing.
//
//   npm run showcase:diff                      measure http://localhost:3000/dev/showcase
//   npm run showcase:diff -- --out=some/dir    where the pictures and the report go
//   npm run showcase:diff -- --url=…           another address (the page must be the measuring page)
//   npm run showcase:diff -- --motion          try the page MOVING instead: arrows, dots, pointer, leaf speeds
//
// WHAT IT ANSWERS. The owner drew the four bands as one 1024-wide picture (scripts/showcase-reference.webp)
// and asked for the page to match it «exactly — sizes, images and the contrast on every place». An eye says
// «close»; this says WHERE it is not, and by how much, in four different ways, because each way is blind to
// something another one sees:
//
//   1 · BOXES.     Every drawn box (pill, card, photograph, chip, button, arrow, dot, portrait) has a known
//                  place in the drawing. The page is asked where it put the same box, and the difference is
//                  printed in pixels: dx, dy, dw, dh.
//   2 · INK.       A box says nothing about the letters inside it. For every line of text the script finds the
//                  ink itself — in the drawing and in the screenshot — and compares its bounding box (which
//                  is the font size and the position), its colour, and its contrast against what is behind it.
//   3 · PATCHES.   Named points of flat colour (the paper, a card's glass, the pill, the chip): ΔE between
//                  the drawing and the page.
//   4 · THE MAP.   Both pictures are cut into 16-pixel cells and every cell is scored. The worst cells are
//                  listed with their coordinates and what stands there, and painted red on a copy of the
//                  page. A cell inside a photograph is ranked apart: a recreated photograph is never the same
//                  pixels, and it must not bury a button that is three pixels off.
//
// It opens the page in a headless browser at exactly 1024 × 1536 at a device ratio of 1, so one unit of the
// stylesheet is one pixel of the drawing. The measuring page holds every animation still (`data-still`).
//
// The browser is driven over its own debugging protocol with Node's built-in WebSocket, so this script
// installs nothing: it needs `sharp`, which the site already has, and Edge or Chrome, which the machine has.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (name, fallback) => {
  const hit = process.argv.find((value) => value.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};
const URL_TO_MEASURE = arg("url", "http://localhost:3000/dev/showcase");
const OUT = path.resolve(arg("out", path.join(os.tmpdir(), "showcase-diff")));
const REFERENCE = path.resolve(arg("reference", path.join(HERE, "showcase-reference.webp")));
const W = 1024;
const H = 1536;
const CELL = 16;

// ---------------------------------------------------------------------------------------------------------
// The drawing, in its own pixels
// ---------------------------------------------------------------------------------------------------------

/** A band of the drawing and the element that draws it. Bands are compared top-aligned to their element. */
const BANDS = [
  { name: "offers", selector: ".showcase-offers", top: 0, bottom: 470 },
  { name: "voices", selector: ".showcase-voices", top: 1140, bottom: 1536 },
];

const OFFER_CARDS = [
  [77, 359],
  [372, 655],
  [668, 950],
];
/**
 * The drawing's three testimonial cards disagree with each other: 309, 295 and 304 wide (it is a painted
 * picture, not a layout). No real row has cards of three widths, so the page is held to the row the drawing
 * MEANS — the same outer edges (45 and 979), the same gaps, three equal cards — and everything inside a card
 * is measured from that card's starting edge (its right one), which is where the drawing's own contents are
 * anchored. Without this the report would list seven pixels of «error» that are the picture arguing with
 * itself.
 */
const VOICE_DRAWN = [
  [45, 354],
  [367, 662],
  [675, 979],
];
const VOICE_GAP = 13.5;
const VOICE_WIDTH = (979 - 45 - 2 * VOICE_GAP) / 3;
const VOICE_CARDS = VOICE_DRAWN.map((_, column) => [45 + column * (VOICE_WIDTH + VOICE_GAP), 45 + column * (VOICE_WIDTH + VOICE_GAP) + VOICE_WIDTH]);
/** Where the five stars start and end in each drawn card, from its right edge. */
const VOICE_STARS = [
  [354 - 330.5, 354 - 259.5],
  [662 - 639.5, 662 - 568.5],
  [979 - 949.5, 979 - 878.5],
];

/**
 * BOXES: [name, band, selector, index, x0, y0, x1, y1] in the drawing's pixels. In a right-to-left row the
 * FIRST card in the document is the rightmost one, so document index 0 is the drawing's third column.
 */
const BOXES = [
  ["offers · pill", "offers", ".showcase-offers .showcase-pill", 0, 445, 24, 579, 51],
  ["offers · arrow left", "offers", ".showcase-offers .showcase-rail__arrow--left", 0, 24, 245, 58, 279],
  ["offers · arrow right", "offers", ".showcase-offers .showcase-rail__arrow--right", 0, 966, 245, 1000, 279],
  ["offers · dot 1 (lit)", "offers", ".showcase-offers .showcase-dot", 0, 484.75, 449.75, 493.25, 458.25],
  ["offers · dot 2", "offers", ".showcase-offers .showcase-dot", 1, 500.75, 450.75, 507.25, 457.25],
  ["offers · dot 4", "offers", ".showcase-offers .showcase-dot", 3, 531.75, 450.75, 538.25, 457.25],
  ...OFFER_CARDS.flatMap(([x0, x1], column) => {
    const index = 2 - column;
    return [
      [`offers · card ${column + 1}`, "offers", ".showcase-offers .showcase-offer", index, x0, 138, x1, 430],
      [`offers · photo ${column + 1}`, "offers", ".showcase-offers .showcase-offer__photo", index, x0, 138, x1, 281],
      [`offers · chip ${column + 1}`, "offers", ".showcase-offers .showcase-chip", index, x0 + 16, 153, null, 175],
      [`offers · button ${column + 1}`, "offers", ".showcase-offers .showcase-offer__go", index, x0 + 15, 394, x0 + 118, 421],
    ];
  }),
  ["voices · pill", "voices", ".showcase-voices .showcase-pill", 0, 442, 1162, 582, 1190],
  ["voices · dot 1 (lit)", "voices", ".showcase-voices .showcase-dot", 0, 484, 1426, 492.5, 1434.5],
  ["voices · dot 4", "voices", ".showcase-voices .showcase-dot", 3, 532.5, 1427, 539, 1433.5],
  ...VOICE_CARDS.flatMap(([x0, x1], column) => {
    const index = 2 - column;
    const [starsNear, starsFar] = VOICE_STARS[column];
    return [
      [`voices · card ${column + 1}`, "voices", ".showcase-voices .showcase-voice", index, x0, 1248, x1, 1393],
      [`voices · portrait ${column + 1}`, "voices", ".showcase-voices .showcase-voice__face", index, x1 - 76, 1270, x1 - 18, 1328],
      [`voices · stars ${column + 1}`, "voices", ".showcase-voices .showcase-stars", index, x1 - starsFar, 1348.5, x1 - starsNear, 1360.5],
    ];
  }),
];

/**
 * INK: [name, band, x0, y0, x1, y1, kind] — a window of the drawing that holds one line of text and nothing
 * else dark. `kind` says what the ink is measured against: "dark" ink on a light ground, or "light" ink on a
 * dark one (the chip).
 */
const INK = [
  ["offers · pill text", "offers", 452, 28, 556, 48, "dark"],
  ["offers · title", "offers", 300, 54, 724, 96, "dark"],
  ["offers · lead", "offers", 330, 97, 694, 122, "dark"],
  ...OFFER_CARDS.flatMap(([x0, x1], column) => [
    [`offers · name ${column + 1}`, "offers", x0 + 60, 291, x1 - 8, 314, "dark"],
    [`offers · kind ${column + 1}`, "offers", x0 + 60, 315, x1 - 8, 333, "dark"],
    [`offers · price ${column + 1}`, "offers", x1 - 86, 361, x1 - 10, 381, "dark"],
    // From 378: the two rows above belong to the tail of the label's last letter.
    [`offers · yield % ${column + 1}`, "offers", x0 + 108, 378, x0 + 172, 389, "dark"],
    [`offers · yield label ${column + 1}`, "offers", x0 + 100, 363, x0 + 178, 376, "dark"],
    [`offers · size ${column + 1}`, "offers", x0 + 14, 364, x0 + 82, 381, "dark"],
    [`offers · button text ${column + 1}`, "offers", x0 + 38, 400, x0 + 112, 416, "dark"],
    [`offers · chip text ${column + 1}`, "offers", x0 + 34, 157, x0 + 72, 171, "light"],
  ]),
  ["voices · pill text", "voices", 452, 1166, 556, 1187, "dark"],
  ["voices · title", "voices", 300, 1196, 724, 1236, "dark"],
  // Two windows per line: the drawing's own (its cards as painted) and the page's (the even row).
  ...VOICE_CARDS.flatMap(([, x1], column) => {
    const drawn = VOICE_DRAWN[column][1];
    const shift = x1 - drawn;
    return [
      [`voices · quote line 1 ${column + 1}`, "voices", drawn - 262, 1281, drawn - 92, 1303, "dark", shift],
      [`voices · quote line 2 ${column + 1}`, "voices", drawn - 262, 1303, drawn - 92, 1322, "dark", shift],
      [`voices · name ${column + 1}`, "voices", drawn - 230, 1346, drawn - 112, 1366, "dark", shift],
      [`voices · role ${column + 1}`, "voices", drawn - 230, 1367, drawn - 112, 1386, "dark", shift],
    ];
  }),
];

/** PATCHES: [name, band, x, y, radius] — flat colour, averaged over a small square. */
const PATCHES = [
  ["paper · under the offers title", "offers", 512, 128, 3],
  ["paper · between cards", "offers", 365, 300, 2],
  ["paper · left margin", "offers", 20, 300, 3],
  ["offers · pill fill", "offers", 452, 37, 2],
  ["offers · card glass (body)", "offers", 220, 345, 3],
  ["offers · card glass (foot)", "offers", 300, 408, 3],
  ["offers · chip fill", "offers", 122, 155.5, 0.5],
  ["offers · button fill", "offers", 108, 399, 1],
  ["offers · arrow fill", "offers", 49, 252, 2],
  ["offers · dot lit", "offers", 489, 454, 1],
  ["offers · dot unlit", "offers", 520, 454, 1],
  ["paper · above the voices title", "voices", 512, 1150, 3],
  ["voices · pill fill", "voices", 449, 1176, 2],
  ["voices · card glass", "voices", 200, 1345, 3],
  ["voices · card glass (top)", "voices", 520, 1265, 3],
  ["paper · under the cards", "voices", 512, 1470, 3],
  ["paper · bottom", "voices", 512, 1525, 3],
];

/** Where a photograph or a leaf stands in the drawing: a cell here is ranked apart from the layout. */
const PICTURES = [
  ...OFFER_CARDS.map(([x0, x1]) => ["photograph", x0, 138, x1, 281]),
  ...VOICE_CARDS.map(([, x1]) => ["portrait", x1 - 78, 1268, x1 - 16, 1330]),
  // Five small gold pictures on cream: two pixels of drift is a large number here and nothing to the eye.
  // Where they stand is judged in the box table.
  ...VOICE_CARDS.map(([, x1]) => ["stars", x1 - 112, 1340, x1 - 14, 1368]),
  ["leaves", 820, 0, 1024, 216],
  ["leaves", 0, 40, 105, 180],
  ["leaves", 945, 216, 1024, 470],
  ["leaves", 0, 1350, 200, 1536],
  ["leaves", 790, 1385, 1024, 1536],
  // The quotation mark in each card: the drawing sets it 20, 25 and 20 in from the edge, one card to the next.
  ...VOICE_CARDS.map(([x0]) => ["icon", x0 + 14, 1264, x0 + 48, 1294]),
  // The small pictures in the two pills: a leaf and a speech bubble, each redrawn, neither pixel-identical.
  ["icon", 556, 26, 578, 50],
  ["icon", 554, 1164, 580, 1188],
  // Not in the drawing: the third depth the owner asked for afterwards (leaves against the lens). Named
  // here so that the map ranks them with the leaves instead of calling them stains on the paper.
  ["leaves", 0, 340, 76, 486],
  ["leaves", 976, 1140, 1024, 1310],
];

// ---------------------------------------------------------------------------------------------------------
// Colour
// ---------------------------------------------------------------------------------------------------------

const hex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const luminance = (c) => 0.2126 * linear(c[0] / 255) + 0.7152 * linear(c[1] / 255) + 0.0722 * linear(c[2] / 255);
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const lab = (c) => {
  const [r, g, b] = c.map((v) => linear(v / 255));
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const deltaE = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
const luma = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

/** A picture as rows of RGB, with the few reads the analysis needs. */
function picture(data, width, height) {
  const at = (x, y) => {
    const i = (Math.max(0, Math.min(height - 1, y)) * width + Math.max(0, Math.min(width - 1, x))) * 3;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const mean = (x0, y0, x1, y1) => {
    const sum = [0, 0, 0];
    let n = 0;
    for (let y = Math.floor(y0); y < y1; y++)
      for (let x = Math.floor(x0); x < x1; x++) {
        const c = at(x, y);
        sum[0] += c[0];
        sum[1] += c[1];
        sum[2] += c[2];
        n++;
      }
    return sum.map((v) => v / Math.max(1, n));
  };
  /**
   * The ink in a window: what stands out from the window's own ground. The ground is the median colour of
   * the window (text covers a minority of any line box); ink is whatever is at least `gap` of luma away
   * from it on the expected side. Returns its bounding box, its core colour (the strongest third, which
   * leaves the anti-aliased edge out) and the ground.
   */
  const ink = (x0, y0, x1, y1, kind, gap = 38) => {
    const pixels = [];
    for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) pixels.push([x, y, at(x, y)]);
    const lumas = pixels.map((p) => luma(p[2])).sort((a, b) => a - b);
    const groundLuma = lumas[Math.floor(lumas.length * (kind === "light" ? 0.3 : 0.7))];
    const ground = [0, 0, 0];
    let groundCount = 0;
    const hits = [];
    for (const p of pixels) {
      const l = luma(p[2]);
      if (Math.abs(l - groundLuma) < 6) {
        ground[0] += p[2][0];
        ground[1] += p[2][1];
        ground[2] += p[2][2];
        groundCount++;
      }
      if (kind === "light" ? l - groundLuma > gap : groundLuma - l > gap) hits.push(p);
    }
    if (hits.length < 6) return null;
    hits.sort((a, b) => (kind === "light" ? luma(b[2]) - luma(a[2]) : luma(a[2]) - luma(b[2])));
    const core = hits.slice(0, Math.max(3, Math.floor(hits.length / 3)));
    const colour = [0, 1, 2].map((k) => core.reduce((s, p) => s + p[2][k], 0) / core.length);
    const xs = hits.map((p) => p[0]);
    const ys = hits.map((p) => p[1]);
    return {
      x0: Math.min(...xs),
      y0: Math.min(...ys),
      x1: Math.max(...xs) + 1,
      y1: Math.max(...ys) + 1,
      count: hits.length,
      colour,
      ground: ground.map((v) => v / Math.max(1, groundCount)),
    };
  };
  return { at, mean, ink, width, height };
}

// ---------------------------------------------------------------------------------------------------------
// The browser
// ---------------------------------------------------------------------------------------------------------

function findBrowser() {
  const candidates = [
    process.env.SHOWCASE_BROWSER,
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) throw new Error("No Edge or Chrome found. Set SHOWCASE_BROWSER to the browser's executable.");
  return found;
}

/** Opens the page, waits for fonts and pictures, returns the screenshot and what the page says of itself. */
/**
 * `promise`, or nothing once `ms` have gone by — and the clock is put away either way. A clock left running
 * behind a race keeps the whole program alive until it rings: with «a minute at most for the page to load»
 * written the plain way, every run of this tool sat for a minute after its work was done.
 */
function atMost(promise, ms) {
  let clock;
  return Promise.race([promise, new Promise((done) => (clock = setTimeout(done, ms)))]).finally(() => clearTimeout(clock));
}

/** Opens `url` in a headless browser of the given size and hands the page to `work`. */
async function withBrowser(url, work, size = { width: W, height: H }) {
  const profile = mkdtempSync(path.join(os.tmpdir(), "showcase-diff-profile-"));
  const child = spawn(
    findBrowser(),
    [
      "--headless=new",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      // Letters in plain grey anti-aliasing. With sub-pixel (LCD) smoothing every stroke has a red and a
      // blue edge, and «the colour of the ink» comes out as a brown or a navy that is nowhere in the page.
      "--disable-lcd-text",
      // A window nobody is looking at is a window the browser lets doze: on a page that is held still
      // nothing is moving, its clocks are slowed, and a wait written as «twelve seconds at most» was seen
      // to outlast forty-five. These keep the page as awake as one on a desk.
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--disable-backgrounding-occluded-windows",
      `--window-size=${size.width},${size.height}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  try {
    const portFile = path.join(profile, "DevToolsActivePort");
    for (let tries = 0; tries < 100 && !existsSync(portFile); tries++) await sleep(100);
    if (!existsSync(portFile)) throw new Error("The browser did not open its debugging port.");
    const port = readFileSync(portFile, "utf8").split("\n")[0].trim();
    let target;
    for (let tries = 0; tries < 50 && !target; tries++) {
      const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).catch(() => []);
      target = list.find((entry) => entry.type === "page");
      if (!target) await sleep(100);
    }
    if (!target) throw new Error("The browser opened no page.");

    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener("open", resolve, { once: true });
      socket.addEventListener("error", () => reject(new Error("Could not reach the browser.")), { once: true });
    });
    let next = 0;
    const waiting = new Map();
    const events = new Map();
    // What the page complains about while it loads: an error in the console is a finding like any other.
    const complaints = [];
    // The dev server swaps a page's code under it whenever any file is saved — by this session or another.
    // A measurement taken across such a swap is a measurement of a page that was being rebuilt, and it
    // must say so instead of reporting broken arrows.
    const rebuilt = { count: 0 };
    const heard = {
      "Runtime.exceptionThrown": (params) => complaints.push(params.exceptionDetails?.exception?.description ?? params.exceptionDetails?.text ?? "exception"),
      "Runtime.consoleAPICalled": (params) => {
        // Only a rebuild counts. «[HMR] connected» is said by every page as it opens, and warning on it
        // would warn on every run — a warning nobody could go on believing.
        if (params.args.some((a) => /\[Fast Refresh\] (rebuilding|done)/.test(String(a.value ?? "")))) rebuilt.count++;
        if (params.type === "error") complaints.push(params.args.map((a) => a.value ?? a.description ?? "").join(" "));
      },
      "Log.entryAdded": (params) => {
        if (params.entry.level === "error") complaints.push(`${params.entry.text} ${params.entry.url ?? ""}`.trim());
      },
    };
    socket.addEventListener("message", (message) => {
      const payload = JSON.parse(message.data);
      if (payload.method && heard[payload.method]) heard[payload.method](payload.params);
      if (payload.id && waiting.has(payload.id)) {
        const { resolve, reject } = waiting.get(payload.id);
        waiting.delete(payload.id);
        if (payload.error) reject(new Error(payload.error.message));
        else resolve(payload.result);
      } else if (payload.method && events.has(payload.method)) {
        events.get(payload.method)(payload.params);
        events.delete(payload.method);
      }
    });
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = ++next;
        const clock = setTimeout(() => {
          waiting.delete(id);
          reject(new Error(`The browser did not answer ${method} within 45 seconds.`));
        }, 45_000);
        waiting.set(id, {
          resolve: (value) => (clearTimeout(clock), resolve(value)),
          reject: (error) => (clearTimeout(clock), reject(error)),
        });
        socket.send(JSON.stringify({ id, method, params }));
      });
    const once = (method) => new Promise((resolve) => events.set(method, resolve));

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Log.enable");
    // `mobile` is what makes the browser obey the page's <meta name="viewport"> as a phone or a tablet
    // does. A desktop browser ignores that tag — and the site now uses it to hand tablets the desktop
    // page — so what a tablet shows can only be seen from here with this on.
    await send("Emulation.setDeviceMetricsOverride", { width: size.width, height: size.height, deviceScaleFactor: 1, mobile: Boolean(size.mobile) });
    if (size.mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    const loaded = once("Page.loadEventFired");
    const navigation = await send("Page.navigate", { url });
    if (navigation.errorText) throw new Error(`${url} did not open (${navigation.errorText}). Is \`npm run dev\` running?`);
    await atMost(loaded, 60_000);

    const result = await work({ send, complaints });
    if (rebuilt.count) console.warn("! The dev server rebuilt the page while it was being measured (a file was saved). Run again before believing a failure.");
    // Asked to close rather than killed: a killed browser leaves helpers behind that keep its profile open.
    const gone = new Promise((resolve) => child.once("exit", resolve));
    await send("Browser.close").catch(() => {});
    await atMost(gone, 4000);
    return result;
  } finally {
    child.kill();
    // The scratch profile is litter, not a result: if Windows still holds a file in it, the measurement
    // stands and the folder is left for the system's own clean-up of the temp directory.
    for (let tries = 0; tries < 6; tries++) {
      try {
        rmSync(profile, { recursive: true, force: true });
        break;
      } catch {
        await sleep(400);
      }
    }
  }
}

/** The still page: where every probed box is, and a picture of the whole sheet. */
async function capture(url, probes) {
  return withBrowser(url, async ({ send, complaints }) => {
    const evaluated = await send("Runtime.evaluate", {
      awaitPromise: true,
      returnByValue: true,
      expression: `(async () => {
        // The dev server's own badge floats over the page; it is not the page.
        const quiet = document.createElement("style");
        quiet.textContent = "nextjs-portal { display: none !important; }";
        document.head.appendChild(quiet);
        // Nothing on the page is rewritten before it is measured — not even a lazy picture's loading hint:
        // a changed attribute is a hydration mismatch, and the tool would be reporting its own footprint.
        // The window is a whole drawing tall, so every lazy picture is inside the browser's loading margin.
        // Everything below is raced against a clock: a picture that never arrives must become a finding
        // («3 pictures not loaded»), not a script that waits for it for ever.
        const within = (promise, ms) => Promise.race([promise, new Promise((done) => setTimeout(done, ms))]);
        await within(document.fonts.ready, 8000);
        // Only pictures that are ON the sheet are waited for: a lazy picture in a card still off to the
        // side of its row has not been asked for, never will be while the row stands still, and waiting
        // for it spent the full twelve seconds of every run on a page that was ready in one.
        const onSheet = (image) => {
          // …on the sheet, and not cut away by the row that scrolls it: walk up, shrinking the box to each clipping parent.
          const r = image.getBoundingClientRect();
          let box = { left: Math.max(r.left, 0), right: Math.min(r.right, innerWidth) };
          for (let parent = image.parentElement; parent; parent = parent.parentElement) {
            if (getComputedStyle(parent).overflowX === "visible") continue;
            const clip = parent.getBoundingClientRect();
            box = { left: Math.max(box.left, clip.left), right: Math.min(box.right, clip.right) };
          }
          return r.width > 0 && box.right - box.left > 1;
        };
        for (let waited = 0; waited < 12000 && [...document.images].some((image) => !image.complete && onSheet(image)); waited += 150) await new Promise((done) => setTimeout(done, 150));
        await within(Promise.all([...document.images].filter((image) => image.complete && image.naturalWidth > 0).map((image) => image.decode().catch(() => {}))), 4000);
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        const box = (node) => { if (!node) return null; const r = node.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.right + scrollX, r.bottom + scrollY]; };
        const probes = ${JSON.stringify(probes)};
        return JSON.stringify({
          title: document.title,
          still: Boolean(document.querySelector(".showcase-flow[data-still]")),
          height: document.documentElement.scrollHeight,
          unit: getComputedStyle(document.querySelector(".showcase-flow") ?? document.body).getPropertyValue("--u"),
          fonts: [...new Set([...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replace(/["']/g, "") + " " + f.weight))],
          // Only pictures that are ON the sheet: a lazy picture in a card still off to the side of its row
          // has not been asked for yet, and that is the page working as designed.
          missing: [...document.images]
            .filter((image) => !image.complete || image.naturalWidth === 0)
            .filter(onSheet)
            .map((image) => image.currentSrc || image.src),
          boxes: probes.map(([selector, index]) => box(document.querySelectorAll(selector)[index])),
        });
      })()`,
    });
    if (evaluated.exceptionDetails) throw new Error("The page threw while being measured: " + evaluated.exceptionDetails.text);
    const page = JSON.parse(evaluated.result.value);
    for (const src of page.missing) complaints.push(`picture not loaded: ${src}`);

    // Two pictures, and the second has to agree with the first. The window itself is photographed as it
    // stands; then the whole page, taller than the window, which the browser paints in strips — and now
    // and then it hands back a strip of the TOP of the page where the bottom should be. That is a fault
    // of the camera, and reported as a fault of the page it would be forty findings about paper that is
    // perfectly fine. So the tall picture is believed only where its top matches the window's.
    const window = Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64");
    const windowRows = await sharp(window).removeAlpha().raw().toBuffer();
    const height = Math.max(H, Math.ceil(page.height));
    for (let tries = 0; tries < 3 && height > H; tries++) {
      const shot = await send("Page.captureScreenshot", {
        format: "png",
        captureBeyondViewport: true,
        clip: { x: 0, y: 0, width: W, height, scale: 1 },
      });
      const png = Buffer.from(shot.data, "base64");
      const rows = await sharp(png).extract({ left: 0, top: 0, width: W, height: H }).removeAlpha().raw().toBuffer();
      let apart = 0;
      for (let i = 0; i < rows.length; i += 3) if (Math.abs(rows[i] - windowRows[i]) + Math.abs(rows[i + 1] - windowRows[i + 1]) + Math.abs(rows[i + 2] - windowRows[i + 2]) > 60) apart++;
      if (apart / (rows.length / 3) < 0.002) return { page, png, height, complaints: [...new Set(complaints)] };
      console.warn(`! The browser's tall picture came back scrambled (${((apart / (rows.length / 3)) * 100).toFixed(1)}% of the window's own pixels wrong). Taking it again.`);
    }
    if (height > H) console.warn("! Measuring the window only: the tall picture would not come out right.");
    return { page, png: window, height: H, complaints: [...new Set(complaints)] };
  });
}

/**
 * The moving page. A picture cannot say whether the row goes round, whether a dot follows it, or whether
 * the three planes of leaves really cross the screen at three speeds — so the page is opened with its
 * motion on, on a desk-sized screen, and put through what a visitor does: both arrows, a dot, the pointer
 * over the band and over a card, and a scroll past each band. Every line is a yes or a no.
 */
async function motion(url) {
  const moving = url + (url.includes("?") ? "&" : "?") + "motion=1";
  return withBrowser(
    moving,
    async ({ send, complaints }) => {
      const evaluated = await send("Runtime.evaluate", {
        awaitPromise: true,
        returnByValue: true,
        expression: `(async () => {
          const wait = (ms) => new Promise((done) => setTimeout(done, ms));
          const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          await Promise.race([document.fonts.ready, wait(8000)]);
          await wait(500);
          const checks = [];
          const check = (name, ok, detail = "") => checks.push({ name, ok: Boolean(ok), detail: String(detail) });
          const flow = document.querySelector(".showcase-flow");
          check("the page is in motion (not held still)", flow && !flow.hasAttribute("data-still"));
          check("this browser has scroll-driven timelines", CSS.supports("animation-timeline: view()"));

          // ---- the row of offers --------------------------------------------------------------------------
          const band = document.querySelector(".showcase-offers");
          band.scrollIntoView({ block: "center" });
          await wait(400);
          const track = band.querySelector(".showcase-rail__track");
          const dots = () => [...band.querySelectorAll(".showcase-dot")];
          const lit = () => dots().findIndex((dot) => dot.getAttribute("aria-current") === "true");
          const settle = async () => {
            let last = NaN;
            for (let i = 0; i < 50; i++) { await wait(110); if (track.scrollLeft === last) break; last = track.scrollLeft; }
            await frames();
          };
          const rtl = getComputedStyle(track).direction === "rtl";
          const next = band.querySelector(rtl ? ".showcase-rail__arrow--left" : ".showcase-rail__arrow--right");
          const previous = band.querySelector(rtl ? ".showcase-rail__arrow--right" : ".showcase-rail__arrow--left");
          const total = dots().length;
          check("both arrows are alive at the start, as drawn", next && previous && !next.disabled && !previous.disabled);
          const edge = (index) => { const t = track.getBoundingClientRect(); const c = track.children[index].getBoundingClientRect(); return rtl ? t.right - c.right : c.left - t.left; };
          const rest = edge(0);
          const seen = [lit()];
          for (let i = 0; i < total; i++) { next.click(); await settle(); seen.push(lit()); if (i === 0) check("a screenful parks a card on the row's edge", Math.abs(edge(3) - rest) < 1.5, "card 4 is " + (edge(3) - rest).toFixed(1) + "px off the edge"); }
          check("«next» walks every screenful and comes round to the first", seen.join(",") === [...Array(total).keys(), 0].join(","), "lit dot: " + seen.map((n) => n + 1).join(" → "));
          previous.click(); await settle();
          check("«previous» from the first screenful goes to the last", lit() === total - 1, "lit dot " + (lit() + 1) + " of " + total);
          dots()[1].click(); await settle();
          check("a dot takes the row to its screenful", lit() === 1, "lit dot " + (lit() + 1));
          dots()[0].click(); await settle();
          await wait(1000);
          next.click(); await wait(90); next.click(); await settle();
          check("two quick clicks on «next» go two screenfuls", lit() === Math.min(2, total - 1), "lit dot " + (lit() + 1));
          dots()[0].click(); await settle();

          // ---- the pointer --------------------------------------------------------------------------------
          const box = band.getBoundingClientRect();
          band.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: box.left + box.width * 0.85, clientY: box.top + box.height * 0.3 }));
          await frames();
          check("the band follows the pointer", Math.abs(parseFloat(band.style.getPropertyValue("--px")) - 0.7) < 0.05, "--px " + band.style.getPropertyValue("--px"));
          const card = track.querySelector(".showcase-card");
          const cardBox = card.getBoundingClientRect();
          card.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: cardBox.left + cardBox.width * 0.9, clientY: cardBox.top + cardBox.height * 0.2 }));
          await frames();
          check("a card leans toward the pointer", parseFloat(card.style.getPropertyValue("--tx")) > 0.6 && parseFloat(card.style.getPropertyValue("--ty")) < -0.4, "--tx " + card.style.getPropertyValue("--tx") + " --ty " + card.style.getPropertyValue("--ty"));

          // ---- the three planes of leaves -----------------------------------------------------------------
          // How far each leaf moves ON THE PAGE while the page scrolls 300 pixels: nothing for a thing that
          // is merely printed on the sheet, more the nearer the leaf is to the lens.
          const drift = async (scene) => {
            const leaves = [...scene.querySelectorAll(".showcase-leaf")];
            const top = scene.getBoundingClientRect().top + scrollY;
            const at = async (y) => { scrollTo(0, y); await frames(); await frames(); return leaves.map((leaf) => leaf.getBoundingClientRect().top + scrollY); };
            const a = await at(Math.max(0, top - innerHeight * 0.55));
            const b = await at(Math.max(0, top - innerHeight * 0.55) + 300);
            const kinds = { far: [], base: [], front: [] };
            leaves.forEach((leaf, i) => kinds[leaf.classList.contains("showcase-leaf--front") ? "front" : leaf.classList.contains("showcase-leaf--near") ? "base" : "far"].push(Math.abs(b[i] - a[i])));
            return Object.fromEntries(Object.entries(kinds).map(([kind, moves]) => [kind, moves.length ? moves.reduce((s, v) => s + v, 0) / moves.length : null]));
          };
          for (const name of ["offers", "voices"]) {
            const scene = document.querySelector(".showcase-" + name);
            if (!scene) continue;
            const d = await drift(scene);
            const said = Object.entries(d).map(([kind, v]) => kind + " " + (v === null ? "—" : v.toFixed(1) + "px")).join(", ");
            check(name + ": the leaves cross the view at three speeds, the nearest fastest", d.far > 0.5 && d.base > d.far && d.front > d.base, said);
          }

          // ---- arrival ------------------------------------------------------------------------------------
          const voices = document.querySelector(".showcase-voices");
          if (voices) {
            voices.scrollIntoView({ block: "center" });
            await frames(); await wait(200); await frames();
            const cards = [...voices.querySelectorAll(".showcase-rail__slide")].slice(0, 3);
            check("the clients' cards have arrived once their band is centred", cards.every((slide) => parseFloat(getComputedStyle(slide).opacity) > 0.98), cards.map((slide) => getComputedStyle(slide).opacity).join(" "));
          }
          return JSON.stringify(checks);
        })()`,
      });
      if (evaluated.exceptionDetails) throw new Error("The page threw while its motion was being tried: " + (evaluated.exceptionDetails.exception?.description ?? evaluated.exceptionDetails.text));
      return { checks: JSON.parse(evaluated.result.value), complaints: [...new Set(complaints)] };
    },
    { width: 1280, height: 800 },
  );
}

// ---------------------------------------------------------------------------------------------------------
// The measurement
// ---------------------------------------------------------------------------------------------------------

const round = (value, digits = 1) => Number(value.toFixed(digits));
const signed = (value) => (value > 0 ? "+" : "") + round(value);

async function main() {
  mkdirSync(OUT, { recursive: true });
  // --ask=file.js: run one expression in the moving page and print what it returns. For the question the
  // fixed checks do not ask yet («what does scrollLeft do in the second after a click?»).
  // With --size=375x812 the page is opened at that size, and with --shot=file.png what is on screen after
  // the expression has run is saved: how the row restacks on a phone is a thing to look at, not to compute.
  // With --mobile the browser behaves as a phone's or a tablet's (touch, and the viewport tag obeyed).
  const ask = arg("ask", "");
  if (ask) {
    const [width, height] = arg("size", "1280x800").split("x").map(Number);
    const shot = arg("shot", "");
    const answer = await withBrowser(
      process.argv.includes("--as-is") ? URL_TO_MEASURE : URL_TO_MEASURE + (URL_TO_MEASURE.includes("?") ? "&" : "?") + "motion=1",
      async ({ send }) => {
        const result = await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: readFileSync(path.resolve(ask), "utf8") });
        if (shot) writeFileSync(path.resolve(shot), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
        return result;
      },
      { width, height, mobile: process.argv.includes("--mobile") },
    );
    console.log(answer.exceptionDetails ? answer.exceptionDetails.exception?.description ?? answer.exceptionDetails.text : answer.result.value);
    return;
  }
  if (process.argv.includes("--motion")) {
    const { checks, complaints } = await motion(URL_TO_MEASURE);
    const lines = ["# The showcase in motion", "", `${URL_TO_MEASURE}?motion=1 · 1280 × 800`, ""];
    for (const { name, ok, detail } of checks) lines.push(`- ${ok ? "yes" : "NO "} · ${name}${detail ? ` — ${detail}` : ""}`);
    for (const text of complaints) lines.push(`- NO  · the page logged an error: ${text.replace(/\s+/g, " ").slice(0, 200)}`);
    writeFileSync(path.join(OUT, "motion.md"), lines.join("\n") + "\n");
    console.log(lines.join("\n"));
    const failed = checks.filter((entry) => !entry.ok).length + complaints.length;
    console.log(`\n${failed} of ${checks.length + complaints.length} did not hold.`);
    if (failed) process.exitCode = 1;
    return;
  }
  /**
   * Findings for a list of measurements. Members of one row («offers · button 1/2/3») are folded into their
   * mean before being judged; a thing drawn once is judged as it is. A single member far from its fellows
   * (more than `stray`) is still reported — that is a card that really is different on the page.
   */
  const measured = [];
  const inked = [];
  const judge = (list, limit, weight, describe, stray = 8) => {
    const rows = new Map();
    for (const item of list) {
      const key = item.name.replace(/ [123]$/, "");
      rows.set(key, [...(rows.get(key) ?? []), item]);
    }
    for (const [key, members] of rows) {
      const keys = Object.keys(members[0].values);
      const mean = Object.fromEntries(keys.map((k) => [k, members.some((m) => m.values[k] === null) ? null : members.reduce((sum, m) => sum + m.values[k], 0) / members.length]));
      const worst = Math.max(...keys.map((k) => Math.abs(mean[k] ?? 0)));
      if (worst > limit) findings.push({ score: worst * weight, text: `${key}${members.length > 1 ? ` (mean of ${members.length})` : ""}: ${describe(mean)}` });
      if (members.length > 1)
        for (const member of members) {
          const off = Math.max(...keys.map((k) => Math.abs((member.values[k] ?? 0) - (mean[k] ?? 0))));
          if (off > stray) findings.push({ score: off * weight, text: `${member.name}: ${round(off)}px away from the other cards' ${key.split(" · ")[1]}` });
        }
    }
  };

  const probes = [...BANDS.map((band) => [band.selector, 0]), ...BOXES.map((box) => [box[2], box[3]])];
  const { page, png, height, complaints } = await capture(URL_TO_MEASURE, probes);
  if (!page.still) console.warn("! The page is not held still (no data-still): arrivals in progress will be measured as errors.");
  writeFileSync(path.join(OUT, "page.png"), png);

  const reference = await sharp(REFERENCE).resize({ width: W, height: H, fit: "fill" }).removeAlpha().raw().toBuffer();
  const rendered = await sharp(png).removeAlpha().raw().toBuffer();
  const ref = picture(reference, W, H);
  const got = picture(rendered, W, height);

  // Where each band really starts on the page. Everything inside a band is compared from the band's own top,
  // so a band that is ten pixels low is ONE finding and not four hundred.
  const shift = {};
  const findings = [];
  const lines = [];
  lines.push(`# The showcase against the drawing`, "", `${URL_TO_MEASURE} · ${W}×${height} · --u = ${page.unit.trim() || "?"} · fonts: ${page.fonts.join(", ") || "none loaded"}`, "");

  if (complaints.length) {
    lines.push("## What the page said while loading", "", ...complaints.map((text) => `- ${text.replace(/\s+/g, " ").slice(0, 400)}`), "");
    for (const text of complaints) findings.push({ score: 300, text: `the page logged an error: ${text.replace(/\s+/g, " ").slice(0, 200)}` });
  }

  lines.push("## Bands", "", "| band | drawing | page | Δtop | Δheight |", "|---|---|---|---|---|");
  BANDS.forEach((band, index) => {
    const box = page.boxes[index];
    if (!box) {
      shift[band.name] = 0;
      findings.push({ score: 1000, text: `${band.name}: the band is not on the page (${band.selector})` });
      lines.push(`| ${band.name} | ${band.top}–${band.bottom} | missing | | |`);
      return;
    }
    shift[band.name] = box[1] - band.top;
    const dTop = box[1] - band.top;
    const dHeight = box[3] - box[1] - (band.bottom - band.top);
    lines.push(`| ${band.name} | ${band.top}–${band.bottom} | ${round(box[1])}–${round(box[3])} | ${signed(dTop)} | ${signed(dHeight)} |`);
    if (Math.abs(dHeight) > 1) findings.push({ score: Math.abs(dHeight) * 4, text: `${band.name}: the band is ${signed(dHeight)}px ${dHeight > 0 ? "taller" : "shorter"} than drawn` });
  });

  // 1 · boxes ---------------------------------------------------------------------------------------------
  lines.push("", "## Boxes (page − drawing, px)", "", "| box | dx | dy | dw | dh | drawing | page |", "|---|---|---|---|---|---|---|");
  BOXES.forEach((spec, index) => {
    const [name, band, , , x0, y0, x1, y1] = spec;
    const box = page.boxes[BANDS.length + index];
    if (!box) {
      findings.push({ score: 500, text: `${name}: not on the page` });
      lines.push(`| ${name} | missing | | | | | |`);
      return;
    }
    const top = box[1] - shift[band];
    const bottom = box[3] - shift[band];
    const dx = box[0] - x0;
    const dy = top - y0;
    const dw = x1 === null ? null : box[2] - box[0] - (x1 - x0);
    const dh = bottom - top - (y1 - y0);
    lines.push(
      `| ${name} | ${signed(dx)} | ${signed(dy)} | ${dw === null ? "·" : signed(dw)} | ${signed(dh)} | ${x0},${y0} ${x1 === null ? "?" : round(x1 - x0)}×${round(y1 - y0)} | ${round(box[0])},${round(top)} ${round(box[2] - box[0])}×${round(bottom - top)} |`,
    );
    measured.push({ name, values: { dx, dy, dw, dh } });
  });
  judge(measured, 1.5, 3, (v) => `dx ${signed(v.dx)} dy ${signed(v.dy)} dw ${v.dw === null ? "·" : signed(v.dw)} dh ${signed(v.dh)}`);

  lines.push(
    "",
    "The same thing drawn three times (card 1, 2, 3) is judged by the MEAN of the three: the page draws its",
    "three cards identically, so whatever differs between the three rows above is the drawing disagreeing",
    "with itself, and no stylesheet can follow it.",
  );

  // 2 · ink -----------------------------------------------------------------------------------------------
  lines.push(
    "",
    "## Ink (the letters themselves)",
    "",
    "A line whose ink is wider on the page than in the drawing is set too large by that ratio: `size ×` is the",
    "factor to multiply its font-size by.",
    "",
    "| text | Δleft | Δright | Δtop | Δbottom | width drawn → page | size × | height drawn → page | colour drawn → page | ΔE | contrast drawn → page |",
    "|---|---|---|---|---|---|---|---|---|---|---|",
  );
  // `slide` is how far the page's window stands from the drawing's (see VOICE_DRAWN): zero everywhere else.
  for (const [name, band, x0, y0, x1, y1, kind, slide = 0] of INK) {
    const s = shift[band];
    const a = ref.ink(x0, y0, x1, y1, kind);
    const b = got.ink(Math.round(x0 + slide), y0 + s, Math.round(x1 + slide), y1 + s, kind);
    if (!a) {
      lines.push(`| ${name} | no ink found in the drawing's window | | | | | | | | | |`);
      continue;
    }
    if (!b) {
      findings.push({ score: 200, text: `${name}: the drawing has text at ${x0},${y0}–${x1},${y1}; the page has none there` });
      lines.push(`| ${name} | nothing on the page in this window | | | | | | | | | |`);
      continue;
    }
    const d = { l: b.x0 - slide - a.x0, r: b.x1 - slide - a.x1, t: b.y0 - s - a.y0, b: b.y1 - s - a.y1 };
    const ha = a.y1 - a.y0;
    const hb = b.y1 - b.y0;
    const dE = deltaE(a.colour, b.colour);
    const ca = contrast(a.colour, a.ground);
    const cb = contrast(b.colour, b.ground);
    lines.push(
      `| ${name} | ${signed(d.l)} | ${signed(d.r)} | ${signed(d.t)} | ${signed(d.b)} | ${a.x1 - a.x0} → ${b.x1 - b.x0} | ${round((a.x1 - a.x0) / (b.x1 - b.x0), 3)} | ${ha} → ${hb} | ${hex(a.colour)} → ${hex(b.colour)} | ${round(dE)} | ${round(ca, 2)} → ${round(cb, 2)} |`,
    );
    // An edge that touches its window means the window cut the ink: the box is not trustworthy on that side.
    const cut = (ink, yShift, xShift) => ink.x0 <= Math.round(x0 + xShift) || ink.x1 >= Math.round(x1 + xShift) || ink.y0 <= y0 + yShift || ink.y1 >= y1 + yShift;
    if (!(cut(a, 0, 0) || cut(b, s, slide))) inked.push({ name, values: { l: d.l, r: d.r, t: d.t, b: d.b } });
    if (dE > 9) findings.push({ score: dE, text: `${name}: ink colour ${hex(a.colour)} drawn, ${hex(b.colour)} on the page (ΔE ${round(dE)})` });
    if (Math.abs(cb - ca) / ca > 0.2) findings.push({ score: (Math.abs(cb - ca) / ca) * 40, text: `${name}: contrast ${round(ca, 2)} drawn, ${round(cb, 2)} on the page` });
  }

  judge(inked, 2, 2.5, (v) => `ink off by left ${signed(v.l)} right ${signed(v.r)} top ${signed(v.t)} bottom ${signed(v.b)}`, 12);

  // 3 · patches -------------------------------------------------------------------------------------------
  lines.push("", "## Patches of flat colour", "", "| patch | drawing | page | ΔE |", "|---|---|---|---|");
  for (const [name, band, x, y, radius] of PATCHES) {
    const s = shift[band];
    const a = ref.mean(x - radius, y - radius, x + radius + 1, y + radius + 1);
    const b = got.mean(x - radius, y - radius + s, x + radius + 1, y + radius + 1 + s);
    const dE = deltaE(a, b);
    lines.push(`| ${name} | ${hex(a)} | ${hex(b)} | ${round(dE)} |`);
    if (dE > 3) findings.push({ score: dE * 2, text: `${name}: ${hex(a)} drawn, ${hex(b)} on the page (ΔE ${round(dE)})` });
  }

  // 4 · the map -------------------------------------------------------------------------------------------
  const cells = [];
  const heat = Buffer.alloc(W * H * 4);
  const totals = {};
  for (const band of BANDS) {
    const s = Math.round(shift[band.name]);
    let sum = 0;
    let over = 0;
    let n = 0;
    for (let cy = band.top; cy < band.bottom; cy += CELL) {
      for (let cx = 0; cx < W; cx += CELL) {
        let cellSum = 0;
        let cellN = 0;
        for (let y = cy; y < Math.min(cy + CELL, band.bottom); y++) {
          for (let x = cx; x < Math.min(cx + CELL, W); x++) {
            const a = ref.at(x, y);
            const b = got.at(x, y + s);
            const diff = (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])) / 3;
            cellSum += diff;
            cellN++;
            sum += diff;
            if (diff > 24) over++;
            n++;
            const i = (y * W + x) * 4;
            const grey = luma(b) * 0.55 + 110;
            const heatLevel = Math.min(1, diff / 70);
            heat[i] = grey + (255 - grey) * heatLevel;
            heat[i + 1] = grey * (1 - heatLevel);
            heat[i + 2] = grey * (1 - heatLevel);
            heat[i + 3] = 255;
          }
        }
        // By overlap, not by centre: a cell with six rows of a photograph in it is a photograph cell, and
        // judging it as bare paper reports the photograph's subject as a stain.
        const inside = PICTURES.find(([, x0, y0, x1, y1]) => cx + CELL > x0 && cx < x1 && cy + CELL > y0 && cy < y1);
        // A cell that holds a line of text is judged by the ink table, letter by letter. Here it would only
        // say that two different renderings of the same word do not overlap pixel for pixel — true of any
        // two fonts, and it used to bury the cells that are really wrong.
        const lettering = INK.some(([, inkBand, x0, y0, x1, y1]) => inkBand === band.name && cx + CELL > x0 && cx < x1 && cy + CELL > y0 && cy < y1);
        cells.push({ band: band.name, x: cx, y: cy, error: cellSum / cellN, kind: inside ? inside[0] : lettering ? "lettering" : "layout" });
      }
    }
    totals[band.name] = { mean: sum / n, over: (over / n) * 100 };
  }
  const where = (cell) => {
    const hit = BOXES.filter(([, band, , , x0, y0, x1, y1]) => band === cell.band && x1 !== null && cell.x + CELL / 2 >= x0 && cell.x + CELL / 2 < x1 && cell.y + CELL / 2 >= y0 && cell.y + CELL / 2 < y1);
    return hit.length ? hit[hit.length - 1][0] : "paper";
  };
  lines.push("", "## The map", "", "| band | mean error (0–255) | pixels off by more than 24 |", "|---|---|---|");
  for (const band of BANDS) lines.push(`| ${band.name} | ${round(totals[band.name].mean, 2)} | ${round(totals[band.name].over, 2)}% |`);
  for (const kind of ["layout", "lettering", "photograph", "portrait", "stars", "icon", "leaves"]) {
    const worst = cells.filter((cell) => cell.kind === kind).sort((a, b) => b.error - a.error).slice(0, kind === "layout" ? 24 : 6);
    if (!worst.length) continue;
    lines.push("", `Worst ${kind} cells (x, y in the drawing; error 0–255):`, "");
    for (const cell of worst) lines.push(`- ${cell.x},${cell.y} · ${round(cell.error)} · ${where(cell)}`);
    if (kind === "layout") for (const cell of worst.slice(0, 8)) if (cell.error > 18) findings.push({ score: cell.error / 3, text: `map: cell ${cell.x},${cell.y} (${where(cell)}) differs by ${round(cell.error)}` });
  }

  // pictures ----------------------------------------------------------------------------------------------
  // Each band as three strips side by side: the drawing, the page (top-aligned to its band), the map.
  for (const band of BANDS) {
    const h = band.bottom - band.top;
    const s = Math.round(shift[band.name]);
    const strip = (buffer, top, channels, rows) =>
      sharp(buffer, { raw: { width: W, height: rows, channels } }).extract({ left: 0, top: Math.max(0, Math.min(rows - h, top)), width: W, height: h }).png().toBuffer();
    const [a, b, c] = await Promise.all([strip(reference, band.top, 3, H), strip(rendered, band.top + s, 3, height), strip(heat, band.top, 4, H)]);
    await sharp({ create: { width: W * 3 + 16, height: h, channels: 3, background: "#101010" } })
      .composite([
        { input: a, left: 0, top: 0 },
        { input: b, left: W + 8, top: 0 },
        { input: c, left: W * 2 + 16, top: 0 },
      ])
      .png()
      .toFile(path.join(OUT, `${band.name}-side.png`));
    await sharp(a).toFile(path.join(OUT, `${band.name}-drawing.png`));
    await sharp(b).toFile(path.join(OUT, `${band.name}-page.png`));
    // The two laid over each other at half strength: a doubled edge is a misplaced edge.
    await sharp(a)
      .composite([{ input: await sharp(b).ensureAlpha(0.5).png().toBuffer(), blend: "over" }])
      .png()
      .toFile(path.join(OUT, `${band.name}-overlay.png`));
  }

  // the verdict -------------------------------------------------------------------------------------------
  findings.sort((a, b) => b.score - a.score);
  const head = ["## What to fix first", "", ...(findings.length ? findings.slice(0, 40).map((f, i) => `${i + 1}. ${f.text}`) : ["Nothing over the thresholds."]), ""];
  lines.splice(4, 0, ...head);
  writeFileSync(path.join(OUT, "report.md"), lines.join("\n") + "\n");
  writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ url: URL_TO_MEASURE, page, shift, totals, findings }, null, 2));

  console.log(head.join("\n"));
  for (const band of BANDS) console.log(`${band.name}: mean error ${round(totals[band.name].mean, 2)} · ${round(totals[band.name].over, 2)}% of pixels off by more than 24`);
  console.log(`\n${findings.length} finding(s). Full report and pictures: ${OUT}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
