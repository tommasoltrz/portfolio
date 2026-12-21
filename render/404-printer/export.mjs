// Crops the renders and saves them as WebP. Run by render.sh.
// Prints each image's place(): its position in pixels of the original render, for printer-404.tsx.
import { createRequire } from "node:module";
import { join } from "node:path";

const require = createRequire(new URL("../../node_modules/.pnpm/node_modules/", import.meta.url));
const sharp = require("sharp");
const [from, to] = process.argv.slice(2);
const input = (name) => join(from, `${name}.png`);
const output = (name) => join(to, `${name}.webp`);

const pixels = (file) => sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

/** The box around everything at least this opaque. */
async function bounds(file, minAlpha) {
  const { data, info } = await pixels(file);
  let [left, top, right, bottom] = [info.width, info.height, 0, 0];
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * 4 + 3] < minAlpha) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

// The frame is as wide as the printer. The sheet rises 504px above the printer's top.
const frame = await bounds(input("day-printer"), 1);
const report = (name, left, top, width) =>
  console.log(`${name}: place(${left - frame.left}, ${top - frame.top + 504}, ${width})`);

for (const name of ["printer", "printer-front"]) {
  const box = await bounds(input(`day-${name}`), 1);
  const options = { alphaQuality: 95, effort: 6 };
  await sharp(input(`day-${name}`)).extract(box).webp({ ...options, quality: 86 }).toFile(output(name));
  await sharp(input(`night-${name}`))
    .extract(box)
    .resize(Math.round(box.width * 0.75))
    .webp({ ...options, quality: 84 })
    .toFile(output(`${name}-dark`));
  report(name, box.left, box.top, box.width);
}

// Shadows and the light pool are rendered at half size, since they are soft anyway.
for (const [source, name, minAlpha] of [
  ["printer-shadow", "printer-shadow", 3],
  ["sheet-shadow", "sheet-shadow", 10],
  ["printer-pool", "light-pool", 1],
]) {
  const box = await bounds(input(source), minAlpha);
  const soft = await sharp(input(source)).blur(2.2).png().toBuffer();
  await sharp(soft)
    .extract(box)
    .resize(Math.round(box.width * 0.7))
    .webp({ quality: 80, alphaQuality: 95, effort: 6 })
    .toFile(output(name));
  report(name, box.left * 2, box.top * 2, box.width * 2);
}

// Each key image holds only what changes: the key and its gap, plus the light it throws around it.
const KEY = { left: 887, top: 331, width: 440, height: 340 };
const GLOW = [255, 62, 38];
const count = KEY.width * KEY.height;
const mask = (values, sigma) =>
  sharp(Buffer.from(values.map((v) => Math.max(0, Math.min(255, v)))), {
    raw: { width: KEY.width, height: KEY.height, channels: 1 },
  })
    .blur(sigma)
    .toColourspace("b-w")
    .raw()
    .toBuffer();

const nightUp = (await pixels(input("key-night-up"))).data;
for (const state of ["lit", "pressed", "lit-pressed"]) {
  // The shape is the same day and night. The lit night renders show it best.
  const shape = (await pixels(input(state === "lit" ? "key-night-lit" : "key-night-lit-pressed"))).data;
  const changed = Array.from({ length: count }, (_, i) => {
    const diff = [0, 1, 2].reduce((sum, c) => sum + Math.abs(shape[i * 4 + c] - nightUp[i * 4 + c]), 0);
    return diff > 42 ? 255 : 0;
  });
  const clean = [...(await mask(changed, 2.2))]; // drops stray specks
  const solid = clean.map((v) => (v > 120 ? 255 : 0));
  const core = await mask(clean.map((v) => (v - 70) * 4), 1);
  const near = await mask(solid, 9);
  const far = await mask(solid, 26);

  for (const [time, strength, suffix] of [
    ["day", 0.95, ""],
    ["night", 0.42, "-dark"],
  ]) {
    const up = (await pixels(input(`key-${time}-up`))).data;
    const key = (await pixels(input(`key-${time}-${state}`))).data;
    const image = Buffer.alloc(count * 4);
    for (let i = 0; i < count; i++) {
      const onPrinter = up[i * 4 + 3] / 255;
      const light = state === "pressed" ? 0 : Math.min(1, (0.55 * near[i] + 0.75 * far[i]) / 255) * strength * onPrinter;
      const cover = core[i] / 255;
      const alpha = cover + light * (1 - cover);
      for (let c = 0; c < 3; c++) {
        image[i * 4 + c] = alpha ? Math.round((key[i * 4 + c] * cover + GLOW[c] * light * (1 - cover)) / alpha) : 0;
      }
      image[i * 4 + 3] = Math.round(alpha * 255);
    }
    await sharp(image, { raw: { width: KEY.width, height: KEY.height, channels: 4 } })
      .resize(Math.round(KEY.width * 0.75))
      .webp({ quality: 86, alphaQuality: 90, effort: 6 })
      .toFile(output(`button-${state}${suffix}`));
  }
}
report("button", KEY.left, KEY.top, KEY.width);
