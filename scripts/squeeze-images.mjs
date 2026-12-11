// Squeeze the site's own pictures: re-encode each WebP at a sane quality and, when a measurement says it is
// drawn much smaller than it is stored, shrink it to what the page needs.
//
//   node scripts/squeeze-images.mjs public/hero public/grove public/landing            (dry run: a report)
//   node scripts/squeeze-images.mjs public/hero public/grove public/landing --write    (replace the files)
//
// WHY THIS EXISTS (owner, 2026-12-11: «images take ages to load, i want a super compact website»). The landing
// page's pictures were exported at near-lossless quality: a first visit on a phone downloaded 3.4 MB of them
// before any scrolling. Nothing about how they look needs that — a cut-out leaf at quality 78 is the same
// leaf at a fifth of the bytes.
//
// WHAT IT DOES TO A FILE
//   · CLEANS THE TRANSPARENCY, which is where most of the weight was. The cut-outs came with an "opaque"
//     interior that was not opaque: alpha 250–253, a different value from pixel to pixel, and a floor of
//     alpha 1–4 specks where the picture should be empty. WebP stores alpha losslessly, so that noise cost
//     more than the colour did (a 1000px tree: 194 KB of colour, 240 KB of alpha). Alpha ≥ 246 becomes 255
//     and alpha ≤ 4 becomes 0 — a change of 2% in opacity that nobody can see and that halves the file;
//   · quality 72 (58 for the pictures that are already blurred on purpose — near/far/soft/blur in the name —
//     where there is no detail left to protect), alpha at 72;
//   · with --plan <json> ([{ path: "/hero/plant.webp", need: 547 }, …], the widest the page draws each
//     picture, in device pixels at 2× on a phone and 1.5× on a laptop): a picture stored wider than that
//     is shrunk to 90% of it — still well over one stored pixel per screen pixel. Files under 20 KB are
//     icons and keep their size;
//   · --cap <px> is the widest any picture may stay (full-bleed photographs);
//   · the result replaces the file only if it is at least 15% smaller — re-squeezing an already squeezed
//     file loses quality for nothing, so a second run changes nothing;
//   · the original is copied to .backup/images/<same path> first (once: an existing backup is never
//     overwritten), because these folders are generated art and some of it cannot be generated twice.
//
// WHAT IT LEAVES ALONE: seamless texture tiles (their alpha IS the picture — /texture/), anything named with
// --skip, and every format but WebP.
import { promises as fs } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? null : args[i + 1];
};
const write = args.includes("--write");
const quality = Number(flag("--quality") ?? 72);
const cap = Number(flag("--cap") ?? Infinity);
const skip = (flag("--skip") ?? "").split(",").filter(Boolean);
const planFile = flag("--plan");
const roots = args.filter((a, i) => !a.startsWith("--") && !["--quality", "--skip", "--plan", "--cap"].includes(args[i - 1]));

const plan = new Map();
if (planFile) {
  for (const row of JSON.parse(await fs.readFile(planFile, "utf8"))) plan.set(row.path, row.need);
}

async function* walk(target) {
  const stat = await fs.stat(target);
  if (stat.isFile()) return void (yield target);
  for (const entry of await fs.readdir(target, { withFileTypes: true })) {
    yield* walk(path.join(target, entry.name));
  }
}

const SOFT = /(near|far|soft|blur|veil)/i;
let before = 0;
let after = 0;
let changed = 0;

for (const root of roots) {
  for await (const file of walk(root)) {
    const rel = "/" + path.relative("public", file).split(path.sep).join("/");
    if (!file.endsWith(".webp") || rel.includes("/texture/") || skip.some((s) => rel.includes(s))) continue;
    const input = await fs.readFile(file);
    const meta = await sharp(input).metadata();
    const need = plan.get(rel);
    const wanted = Math.min(need ? Math.ceil(need * 0.9) : meta.width, cap);
    // Small files are icons: shrinking one saves a kilobyte and costs its edge on a 3× phone.
    const target = input.length > 20 * 1024 && meta.width > wanted * 1.1 ? wanted : meta.width;
    const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (meta.hasAlpha) {
      for (let i = 3; i < data.length; i += 4) {
        if (data[i] >= 246) data[i] = 255;
        else if (data[i] <= 4) data[i] = 0;
      }
    }
    let pipeline = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
    if (!meta.hasAlpha) pipeline = pipeline.removeAlpha();
    if (target < meta.width) pipeline = pipeline.resize({ width: target, kernel: "lanczos3" });
    const output = await pipeline
      .webp({ quality: SOFT.test(rel) ? Math.min(quality, 58) : quality, alphaQuality: 72, effort: 6, smartSubsample: true })
      .toBuffer();
    before += input.length;
    if (output.length > input.length * 0.85) {
      after += input.length;
      continue;
    }
    after += output.length;
    changed += 1;
    const kb = (n) => `${Math.round(n / 1024)}`.padStart(4);
    console.log(`${kb(input.length)} → ${kb(output.length)} KB  ${meta.width}${target < meta.width ? `→${target}` : ""}px  ${rel}`);
    if (write) {
      const backup = path.join(".backup", "images", rel);
      await fs.mkdir(path.dirname(backup), { recursive: true });
      await fs.access(backup).catch(() => fs.writeFile(backup, input));
      await fs.writeFile(file, output);
    }
  }
}

console.log(`${changed} pictures ${write ? "squeezed" : "would be squeezed"}: ${Math.round(before / 1024)} KB → ${Math.round(after / 1024)} KB`);
