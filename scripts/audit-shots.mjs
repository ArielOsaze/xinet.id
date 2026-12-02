import { spawn } from "node:child_process";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const [, , url, prefix, widthArg = "1600", heightArg = "1000", mobileArg = "0"] = process.argv;

if (!url || !prefix) {
  console.error("usage: node scripts/audit-shots.mjs <url> <out-prefix> [w] [h] [mobile]");
  process.exit(1);
}

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const port = 9700 + Math.floor(Math.random() * 200);
const profile = await mkdtemp(path.join(tmpdir(), "xinet-audit-"));
const width = Number(widthArg);
const height = Number(heightArg);
const mobile = mobileArg === "1";

const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--hide-scrollbars",
    "--force-device-scale-factor=1",
    "--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForPort() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return;
    } catch {}
    await sleep(100);
  }
  throw new Error("Chrome debug port did not open");
}

await waitForPort();

const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json());
const target = list.find((t) => t.type === "page");
if (!target) throw new Error("No page target");

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.onopen = resolve;
  ws.onerror = reject;
});

let seq = 0;
const pending = new Map();
const events = new Map();

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    return;
  }
  if (msg.method && events.has(msg.method)) {
    for (const fn of events.get(msg.method)) fn(msg.params);
  }
};

function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

function once(method, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout ${method}`)), timeout);
    const fn = (params) => {
      clearTimeout(timer);
      events.get(method)?.delete(fn);
      resolve(params);
    };
    if (!events.has(method)) events.set(method, new Set());
    events.get(method).add(fn);
  });
}

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width,
  height,
  deviceScaleFactor: 1,
  mobile,
});
if (mobile) await send("Emulation.setTouchEmulationEnabled", { enabled: true });

const loaded = once("Page.loadEventFired").catch(() => null);
await send("Page.navigate", { url });
await loaded;
await sleep(5000);
await send("Runtime.evaluate", { expression: "document.fonts.ready" }).catch(() => null);

const heightOf = async () => {
  const res = await send("Runtime.evaluate", {
    expression: "document.documentElement.scrollHeight",
    returnByValue: true,
  });
  return res.result.value;
};

const scrollTo = async (y) => {
  await send("Runtime.evaluate", {
    expression: `window.scrollTo(0, ${y})`,
  }).catch(() => null);
};

// Walk the whole page first so every one-shot reveal has fired, then capture
// viewport slices at the same positions a visitor would actually see.
const total = await heightOf();
const tourStep = Math.round(height * 0.7);
for (let y = 0; y <= total; y += tourStep) {
  await scrollTo(y);
  await sleep(260);
}
await sleep(600);
await scrollTo(0);
await sleep(900);

const positions = [];
for (let y = 0; y < total; y += height) positions.push(y);
const last = Math.max(0, total - height);
if (positions[positions.length - 1] !== last) positions.push(last);

let index = 0;
for (const y of positions) {
  await scrollTo(y);
  await sleep(900);
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    captureBeyondViewport: false,
  });
  const out = `${prefix}-${String(index).padStart(2, "0")}.png`;
  await writeFile(out, Buffer.from(shot.data, "base64"));
  console.log(`${out} y=${y}`);
  index++;
}

console.log(`done total=${total} shots=${index}`);
ws.close();
chrome.kill();
await sleep(500);
process.exit(0);
