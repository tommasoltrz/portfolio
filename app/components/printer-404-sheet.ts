/**
 * The 404 printer's sheet of paper: its shape, and what happens when it is
 * pulled. Lengths are in pixels of the original render (FRAME) unless noted.
 */

export const FRAME = { width: 888, height: 1130 };

// The sheet is 144 × 193 units. It leaves the slot straight, then leans back
// more and more. To draw that bend, the curve is a stack of thin windows that
// each show their own slice of the same sheet, sliding through as it prints.
export const SHEET = { width: 144, height: 193, bendAt: 140 };
const SLICES = 28;
const SLICE = SHEET.bendAt / SLICES;
export const MAX_LEAN = (20 * Math.PI) / 180;
const PX_PER_UNIT = 505.2 / SHEET.width;

/** Where the paper gives way, in sheet units. At rest it sits just inside the slot. */
export const TEAR_AT = 169;
/** Where the paper disappears behind the bar at rest. */
export const BAR_AT = 164;

type Point = { x: number; y: number };
type Vector = [x: number, y: number, z: number]; // right along the slot, down, out of the printer
export type Color = [r: number, g: number, b: number];

export type Slice = {
  from: number;
  height: number;
  left: number;
  top: number;
  /** One unit across and one unit down the slice, as the camera sees them. */
  across: Point;
  down: Point;
  /** How much light it catches: 0 in the printer's upright position, 1 when it leans back. */
  light: number;
  /** False when the camera sees the blank back of the paper. */
  isFront: boolean;
};

/**
 * How the sheet is turned. Paper can't stretch or bend two ways at once, so it
 * is a stiff plane with one curl along its length, and everything else is a turn.
 */
type Pose = {
  /** Scales the curl: 0 is flat, 1 is how the sheet rests in the printer. */
  bend: number;
  /** Radians. Tips the top away from the viewer; about 1.57 lies face up. */
  pitch: number;
  /** Radians. Turns it like a door. */
  yaw: number;
  /** Radians. Tilts it to one side, like a wing. */
  bank: number;
  /** Curl around the middle of the sheet instead of the slot. */
  isLoose: boolean;
};

const RESTING: Pose = { bend: 1, pitch: 0, yaw: 0, bank: 0, isLoose: false };

const curlAt = (slice: number) => MAX_LEAN * ((slice + 0.5) / SLICES) ** 1.1;
const MIDDLE = { u: SHEET.width / 2, v: TEAR_AT / 2 };
const MIDDLE_CURL = curlAt((SHEET.bendAt - MIDDLE.v) / SLICE);

// The camera the printer was rendered with. It has no perspective.
const CAMERA_X: Vector = [0.8829, 0, 0.4695];
const CAMERA_Y: Vector = [-0.1984, 0.9063, 0.3732];

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const project = (v: Vector): Point => ({ x: dot(v, CAMERA_X), y: dot(v, CAMERA_Y) });

function turn([x, y, z]: Vector, pitch: number, yaw: number, bank: number): Vector {
  [y, z] = [y * Math.cos(pitch) - z * Math.sin(pitch), y * Math.sin(pitch) + z * Math.cos(pitch)];
  [x, z] = [x * Math.cos(yaw) - z * Math.sin(yaw), x * Math.sin(yaw) + z * Math.cos(yaw)];
  [x, y] = [x * Math.cos(bank) - y * Math.sin(bank), x * Math.sin(bank) + y * Math.cos(bank)];
  return [x, y, z];
}

export function shapeSheet({ bend, pitch, yaw, bank, isLoose }: Pose = RESTING): Slice[] {
  const slice = (from: number, height: number, curl: number, below?: Slice): Slice => {
    const lean = pitch + bend * (isLoose ? curl - MIDDLE_CURL : curl);
    const across = project(turn([PX_PER_UNIT, 0, 0], lean, yaw, bank));
    const down = project(turn([0, PX_PER_UNIT, 0], lean, yaw, bank));
    const normal = turn([0, 0, 1], lean, yaw, bank);
    return {
      from,
      height,
      left: below ? below.left - down.x * SLICE : 171.6,
      top: below ? below.top - down.y * SLICE : 590,
      across,
      down,
      light: (dot(normal, [-0.35, -0.8, 0.5]) - 0.5) / 0.24,
      isFront: across.x * down.y - across.y * down.x > 0,
    };
  };

  const slices = [slice(SHEET.bendAt, SHEET.height - SHEET.bendAt, 0)];
  for (let i = 0; i < SLICES; i++) {
    // One extra unit of height tucks each slice under the next, hiding the seams.
    slices.unshift(slice(SHEET.bendAt - (i + 1) * SLICE, SLICE + 1, curlAt(i), slices[0]));
  }
  return slices;
}

export function sliceTransform({ left, top, across, down }: Slice) {
  const matrix = [across.x, across.y, down.x, down.y, left, top];
  return `matrix(${matrix.map((n) => n.toFixed(3)).join(" ")})`;
}

const SHADE: Color = [42, 33, 24];

/** A printed color in the light its slice catches. */
export function sliceFill(color: Color, { light }: Slice) {
  const amount = Math.min(0.4, Math.max(-0.07, 0.17 * (1 - light)));
  const toward = amount < 0 ? 255 : null;
  return `rgb(${color.map((c, i) => Math.round(c + ((toward ?? SHADE[i]) - c) * Math.abs(amount))).join(" ")})`;
}

/** Sheet units to frame pixels. */
function toFrame(slices: Slice[], u: number, v: number): Point {
  const slice = slices.findLast(({ from }) => v >= from) ?? slices[0];
  const along = v - slice.from;
  return {
    x: slice.left + u * slice.across.x + along * slice.down.x,
    y: slice.top + u * slice.across.y + along * slice.down.y,
  };
}

/** Frame pixels to sheet units. */
function toSheet(slices: Slice[], point: Point) {
  let u = 0;
  let v = 0;
  for (const { from, left, top, across, down } of slices) {
    const dx = point.x - left;
    const dy = point.y - top;
    const det = across.x * down.y - across.y * down.x;
    u = (dx * down.y - dy * down.x) / det;
    v = from + (across.x * dy - across.y * dx) / det;
    if (v < from + SLICE) break;
  }
  return { u: clamp(u, 0, SHEET.width), v: clamp(v, 0, TEAR_AT) };
}

// How the pull feels, in screen pixels.
const SLACK = 24; // pulled this far, the paper is taut and starts to tear
const TEAR = 60; // and this much further, it comes off
const GRAVITY = 1700;
const FLOAT = 400; // the speed at which air under a flat sheet carries its weight
const MAX_THROW = 2000;

const TEAR_ANGLE = 0.16; // radians the sheet swings open before it comes off
const MAX_RISE = 4.5 * 0.9063 * PX_PER_UNIT;

const slot = shapeSheet();
const barLeft = toFrame(slot, 0, BAR_AT);
const barRight = toFrame(slot, SHEET.width, BAR_AT);
const barCenter = { x: (barLeft.x + barRight.x) / 2, y: (barLeft.y + barRight.y) / 2 };

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** Follows less and less, and never gets past `limit`. */
const resist = (distance: number, limit: number) =>
  (distance * limit) / (limit + Math.abs(distance));

function rotate(point: Point, around: Point, angle: number): Point {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const x = point.x - around.x;
  const y = point.y - around.y;
  return { x: around.x + x * cos - y * sin, y: around.y + x * sin + y * cos };
}

class Spring {
  velocity = 0;
  constructor(public value: number) {}
  step(target: number, response: number, damping: number, dt: number) {
    const omega = (2 * Math.PI) / response;
    this.velocity +=
      (omega * omega * (target - this.value) - 2 * damping * omega * this.velocity) * dt;
    this.value += this.velocity * dt;
  }
  isResting(target: number, tolerance: number) {
    return Math.abs(this.value - target) < tolerance && Math.abs(this.velocity) < tolerance * 10;
  }
}

/**
 * Lets the sheet in `layer` be pulled, torn off and dropped. The layer fills
 * the frame and stays the same element throughout, so the pointer never loses it.
 */
export function makeRippable(
  layer: HTMLElement,
  { onTear, onGone, colors }: { onTear: () => void; onGone: () => void; colors: Record<string, Color> },
) {
  const windows = [...layer.querySelectorAll<SVGGElement>("[data-slice]")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  let state: "attached" | "loose" | "fading" = "attached";
  let slices = shapeSheet();
  let drawnPose = "";
  let scale = 1; // screen pixels per frame pixel
  let raf = 0;
  let last = 0;

  // The held spot, in sheet units, and where it is in the frame.
  let grip = { u: SHEET.width / 2, v: 70 };
  let position = toFrame(slices, grip.u, grip.v);
  const angle = new Spring(0);
  const bend = new Spring(1);

  // While attached: how far the sheet gives, and how much of it has torn.
  const sway = new Spring(0);
  const rise = new Spring(0);
  let torn = 0;
  let tornBefore = 0;
  let tearSide = 0; // 1 opens on the left and swings clockwise, -1 the opposite

  // While loose.
  const pitch = new Spring(0);
  const yaw = new Spring(0);
  const bank = new Spring(0);
  const lagX = new Spring(0);
  const lagY = new Spring(0);
  let velocity: Vector = [0, 0, 0];
  let rocking = 0;

  let pointer: { id: number; start: Point; now: Point; trail: (Point & { time: number })[] } | null =
    null;

  const toLayer = (event: PointerEvent): Point => {
    // The layer is moved by a transform, so measure from the box it started in.
    const box = state === "attached" ? layer.parentElement!.getBoundingClientRect() : looseBox;
    return { x: (event.clientX - box.left) / scale, y: (event.clientY - box.top) / scale };
  };
  let looseBox = { left: 0, top: 0 };

  function pointerVelocity(now: number) {
    if (!pointer) return { x: 0, y: 0 };
    const recent = pointer.trail.filter(({ time }) => now - time < 90);
    const first = recent[0];
    const final = recent[recent.length - 1];
    if (!first || final.time - first.time < 8) return { x: 0, y: 0 };
    const seconds = (final.time - first.time) / 1000;
    const limit = MAX_THROW / scale;
    return {
      x: clamp((final.x - first.x) / seconds, -limit, limit),
      y: clamp((final.y - first.y) / seconds, -limit, limit),
    };
  }

  function shape() {
    const pose = {
      bend: bend.value,
      pitch: pitch.value,
      yaw: yaw.value,
      bank: bank.value,
      isLoose: state !== "attached",
    };
    const key = [pose.bend, pose.pitch, pose.yaw, pose.bank].map((n) => n.toFixed(3)).join();
    if (key === drawnPose) return;
    drawnPose = key;
    slices = shapeSheet(pose);
    const transforms = slices.map(sliceTransform);
    for (const el of windows) {
      const slice = slices[Number(el.dataset.slice)];
      el.setAttribute("transform", transforms[Number(el.dataset.slice)]);
      const color = colors[el.dataset.print ?? ""];
      if (!color) continue;
      el.setAttribute("fill", sliceFill(color, slice));
      // The back of the paper is blank.
      if (el.dataset.print !== "paper") el.style.visibility = slice.isFront ? "" : "hidden";
    }
  }

  function draw() {
    shape();
    const held = toFrame(slices, grip.u, grip.v);
    if (state === "attached") poseAttached(held);
    const percent = (x: number, y: number) =>
      `${((x / FRAME.width) * 100).toFixed(3)}%, ${((y / FRAME.height) * 100).toFixed(3)}%`;
    layer.style.transform = `translate(${percent(position.x, position.y)}) rotate(${angle.value.toFixed(4)}rad) translate(${percent(-held.x, -held.y)})`;
  }

  /** The slot holds the sheet: it tilts around the bar, then swings open where it has torn. */
  function poseAttached(held: Point) {
    const tilt = sway.value / Math.max(barCenter.y - held.y, 120);
    const open = tearSide * torn * TEAR_ANGLE;
    const tilted = rotate(held, barCenter, tilt);
    tilted.y -= rise.value;
    position = rotate(tilted, tearSide > 0 ? barRight : barLeft, open);
    angle.value = tilt + open;
  }

  function pull(dt: number) {
    if (!pointer) {
      sway.step(0, 0.28, 0.35, dt);
      rise.step(0, 0.28, 0.45, dt);
      bend.step(1, 0.35, 0.45, dt);
      return;
    }
    const x = pointer.now.x - pointer.start.x;
    const y = pointer.now.y - pointer.start.y;
    const distance = Math.hypot(x, y) * scale;
    sway.value = resist(x, 34 / scale);
    sway.velocity = 0;
    rise.value = clamp(resist(-y, MAX_RISE * 1.4), -MAX_RISE * 0.3, MAX_RISE);
    rise.velocity = 0;
    bend.step(1 - 0.8 * Math.min(1, distance / SLACK), 0.16, 1, dt);

    if (distance <= SLACK) return;
    if (!tearSide) {
      const held = toFrame(slices, grip.u, grip.v);
      const twist = (held.x - barCenter.x) * y - (held.y - barCenter.y) * x;
      tearSide = twist < 0 ? -1 : 1;
      for (const el of layer.querySelectorAll("[data-tear]")) {
        el.setAttribute("clip-path", `url(#tear-${el.getAttribute("data-tear")})`);
      }
    }
    // Paper doesn't heal: easing off keeps the tear, pulling again carries on.
    torn = Math.max(torn, Math.min(1, tornBefore + (distance - SLACK) / TEAR));
    if (torn === 1) {
      poseAttached(toFrame(slices, grip.u, grip.v));
      detach();
      lagX.value = position.x - pointer.now.x;
      lagY.value = position.y - pointer.now.y;
    }
  }

  function detach() {
    const box = layer.parentElement!.getBoundingClientRect();
    state = "loose";
    // Same shape, now measured from the middle of the sheet.
    pitch.value = bend.value * MIDDLE_CURL;
    pitch.velocity = bend.velocity * MIDDLE_CURL;
    looseBox = { left: box.left, top: box.top };
    for (const el of layer.querySelectorAll("[data-tear]")) {
      el.setAttribute("clip-path", `url(#tear-${el.getAttribute("data-tear")})`);
    }
    // Torn off halfway through printing, it stays as short as it was.
    for (const animation of layer.getAnimations({ subtree: true })) {
      if (animation instanceof CSSAnimation) animation.pause();
    }
    layer.dataset.loose = "";
    // Fixed, so it can leave the page without making it scroll.
    Object.assign(layer.style, {
      position: "fixed",
      inset: "auto",
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${box.height}px`,
    });
    onTear();
  }

  function carry(dt: number, now: number) {
    if (!pointer) return;
    const speed = pointerVelocity(now);
    lagX.step(0, 0.2, 0.7, dt);
    lagY.step(0, 0.2, 0.7, dt);
    position = { x: pointer.now.x + lagX.value, y: pointer.now.y + lagY.value };
    // It turns to face whoever holds it, and swings a little behind the hand.
    const x = clamp((speed.x * scale) / MAX_THROW, -1, 1);
    const y = clamp((speed.y * scale) / MAX_THROW, -1, 1);
    pitch.step(0.16 - y * 0.7, 0.5, 0.75, dt);
    yaw.step(0.32 - x * 0.8, 0.5, 0.75, dt);
    bank.step(0, 0.5, 0.9, dt);
    angle.step(clamp(x * 0.9, -0.35, 0.35), 0.5, 0.65, dt);
    bend.step(1 + Math.hypot(x, y) * 0.6, 0.4, 1, dt);
  }

  /**
   * A sheet falls lying on the air, face up. Air blocks it flat-on but lets it
   * slide edge-on, so as it rocks from side to side it swoops the way it tilts.
   */
  function fall(dt: number) {
    rocking += dt * 4.4;
    bank.step(Math.sin(rocking) * 0.5, 0.45, 0.9, dt);
    pitch.step(1.05 + Math.sin(rocking * 0.5 + 1) * 0.15, 0.9, 0.85, dt);
    yaw.step(Math.sin(rocking * 0.35) * 0.5, 1.4, 1, dt);
    angle.step(0, 0.9, 1, dt);

    const face = turn([0, 0, 1], pitch.value, yaw.value, bank.value);
    const float = FLOAT / scale;
    const gravity = GRAVITY / scale;
    velocity[1] += gravity * dt;
    const flatOn = dot(velocity, face);
    const slowed = flatOn / (1 + ((gravity * Math.abs(flatOn)) / float ** 2) * dt);
    // Even edge-on, paper is too light to keep a fast throw going.
    const slide = 1 / (1 + (1 + (3.5 * Math.hypot(...velocity)) / (2 * float)) * dt);
    velocity = velocity.map(
      (v, i) => (v - flatOn * face[i]) * slide + slowed * face[i],
    ) as Vector;
    // The air pushes the edges up; the curl from the roll pulls them back down.
    bend.step(1 + clamp(slowed / float, -1.2, 1.2) * 1.3, 0.6, 1, dt);

    const seen = project(velocity);
    position = { x: position.x + seen.x * dt, y: position.y + seen.y * dt };
  }

  function frame(now: number) {
    // Small steps keep the springs steady when a frame is late.
    const elapsed = Math.min(0.05, (now - last) / 1000);
    last = now;
    const steps = Math.max(1, Math.ceil(elapsed * 240));
    for (let i = 0; i < steps; i++) {
      const dt = elapsed / steps;
      if (state === "attached") pull(dt);
      else if (pointer) carry(dt, now);
      else fall(dt);
    }
    draw();

    const isGone = state === "loose" && looseBox.top + (position.y - 700) * scale > innerHeight;
    if (isGone) return onGone();
    const isResting =
      state === "attached" &&
      !pointer &&
      sway.isResting(0, 0.05) &&
      rise.isResting(0, 0.05) &&
      bend.isResting(1, 0.005);
    raf = isResting || state === "fading" ? 0 : requestAnimationFrame(frame);
  }

  function run() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function letGo(thrown: Point) {
    // From here on it turns around its middle, not around the hand.
    const held = toFrame(slices, grip.u, grip.v);
    const middle = toFrame(slices, MIDDLE.u, MIDDLE.v);
    const offset = rotate({ x: middle.x - held.x, y: middle.y - held.y }, { x: 0, y: 0 }, angle.value);
    position = { x: position.x + offset.x, y: position.y + offset.y };
    grip = { ...MIDDLE };
    velocity = CAMERA_X.map((x, i) => thrown.x * x + thrown.y * CAMERA_Y[i]) as Vector;
    if (reducedMotion.matches) {
      state = "fading";
      layer.style.pointerEvents = "none";
      layer.animate({ opacity: [1, 0] }, { duration: 250, fill: "forwards" }).onfinish = onGone;
    } else {
      rocking = thrown.x < 0 ? Math.PI : 0;
      run();
    }
  }

  function onPointerDown(event: PointerEvent) {
    if (pointer || event.button !== 0 || state === "fading") return;
    event.preventDefault();
    layer.setPointerCapture(event.pointerId);
    if (state === "attached") scale = layer.offsetWidth / FRAME.width;

    // Hold it by the exact spot that was touched, even in mid-air.
    const at = toLayer(event);
    const held = toFrame(slices, grip.u, grip.v);
    const flat = rotate({ x: at.x - position.x, y: at.y - position.y }, { x: 0, y: 0 }, -angle.value);
    grip = toSheet(slices, { x: flat.x + held.x, y: flat.y + held.y });
    position = at;
    tornBefore = torn;
    lagX.value = lagY.value = lagX.velocity = lagY.velocity = 0;
    pointer = { id: event.pointerId, start: at, now: at, trail: [{ ...at, time: performance.now() }] };
    layer.dataset.held = "";
    layer.style.willChange = "transform";
    run();
  }

  function onPointerMove(event: PointerEvent) {
    if (event.pointerId !== pointer?.id) return;
    pointer.now = toLayer(event);
    pointer.trail.push({ ...pointer.now, time: performance.now() });
    if (pointer.trail.length > 24) pointer.trail.shift();
  }

  function onPointerEnd(event: PointerEvent) {
    if (event.pointerId !== pointer?.id) return;
    // A flick can cross the tear threshold and end between two frames.
    // Apply the release point without advancing the simulation clock.
    if (event.type === "pointerup") {
      onPointerMove(event);
      if (state === "attached") pull(0);
      else carry(0, performance.now());
    }
    const thrown = event.type === "pointerup" ? pointerVelocity(performance.now()) : { x: 0, y: 0 };
    pointer = null;
    delete layer.dataset.held;
    if (state === "loose") letGo(thrown);
  }

  layer.addEventListener("pointerdown", onPointerDown);
  layer.addEventListener("pointermove", onPointerMove);
  layer.addEventListener("pointerup", onPointerEnd);
  layer.addEventListener("pointercancel", onPointerEnd);
  layer.addEventListener("lostpointercapture", onPointerEnd);

  return {
    /** Throws the sheet out of the printer, without a hand. */
    eject() {
      if (state !== "attached" || pointer) return;
      // Allow partial prints, but only once the leading edge clears the bar.
      const feed = parseFloat(getComputedStyle(layer).getPropertyValue("--print-feed"));
      if (feed >= BAR_AT) return;
      scale = layer.offsetWidth / FRAME.width;
      detach();
      const side = tearSide || (Math.random() < 0.5 ? -1 : 1);
      angle.velocity = side * 2;
      letGo({ x: (side * 300) / scale, y: -1100 / scale });
    },
    destroy() {
      cancelAnimationFrame(raf);
      layer.removeEventListener("pointerdown", onPointerDown);
      layer.removeEventListener("pointermove", onPointerMove);
      layer.removeEventListener("pointerup", onPointerEnd);
      layer.removeEventListener("pointercancel", onPointerEnd);
      layer.removeEventListener("lostpointercapture", onPointerEnd);
    },
  };
}
