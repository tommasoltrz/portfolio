"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import type { CSSProperties, ReactNode, Ref } from "react";
import Image, { type StaticImageData } from "next/image";
import buttonLit from "@/public/404/button-lit.webp";
import buttonLitDark from "@/public/404/button-lit-dark.webp";
import buttonLitPressed from "@/public/404/button-lit-pressed.webp";
import buttonLitPressedDark from "@/public/404/button-lit-pressed-dark.webp";
import buttonPressed from "@/public/404/button-pressed.webp";
import buttonPressedDark from "@/public/404/button-pressed-dark.webp";
import lightPool from "@/public/404/light-pool.webp";
import printer from "@/public/404/printer.webp";
import printerDark from "@/public/404/printer-dark.webp";
import printerFront from "@/public/404/printer-front.webp";
import printerFrontDark from "@/public/404/printer-front-dark.webp";
import printerShadow from "@/public/404/printer-shadow.webp";
import sheetShadow from "@/public/404/sheet-shadow.webp";
import styles from "./printer-404.module.css";
import {
  BAR_AT,
  FRAME,
  SHEET,
  TEAR_AT,
  makeRippable,
  shapeSheet,
  sliceFill,
  sliceTransform,
  type Color,
} from "./printer-404-sheet";

const layer = "absolute h-auto max-w-none";
const MAX_LOOSE_SHEETS = 3;

// Positions below are in pixels of the original render, inside its frame.
const place = (left: number, top: number, width: number) => ({
  left: `${((left / FRAME.width) * 100).toFixed(2)}%`,
  top: `${((top / FRAME.height) * 100).toFixed(2)}%`,
  width: `${((width / FRAME.width) * 100).toFixed(2)}%`,
});

const slices = shapeSheet();

const PAPER: Color = [242, 236, 221];
const INK: Color = [29, 26, 23];
// One per print, in turn. They share a lightness, except the amber, which would be brown.
const BLOCK_COLORS: Color[] = [
  [236, 89, 85],
  [70, 151, 228],
  [70, 169, 104],
  [228, 158, 34],
  [160, 124, 219],
];

// Printed one color at a time across the whole bend, like a real press. Drawing
// a slice in full before the next would let paper show through at every seam.
const PASSES = ["paper", "block", "ink"] as const;

/** What gets printed. The lowest part stays inside the slot. */
function SheetArtwork() {
  return (
    <>
      <rect id="sheet-paper" width={SHEET.width} height={SHEET.height} />
      <rect id="sheet-block" x="9" y="76" width="126" height="117" />
      <path
        id="sheet-leaf"
        d="M0 2C-10 -2 -19 -12 -19 -23C-19 -36 -7 -42 4 -50C8 -54 13 -54 14 -48C15 -42 20 -35 20 -25C19 -12 11 -2 2 2Z"
      />
      <g id="sheet-ink">
        <text x="9" y="14" fontSize="6.5" fontWeight="650">
          N° 404
        </text>
        <text x="135" y="14" fontSize="6.5" fontWeight="650" textAnchor="end">
          Not found
        </text>
        <rect x="9" y="19" width="126" height="0.9" />
        <text x="5" y="68" fontSize="63" fontWeight="850" letterSpacing="-2.9">
          404.
        </text>
        {/* The favicon's leaves, growing out of the slot: the printer is the pot. */}
        <path d="M68.75 193V130H75.25V193Z" />
        <path d="M72 176Q70 155 52 146M72 176Q74 155 92 146" fill="none" stroke="#1d1a17" strokeWidth="6.5" strokeLinecap="round" />
        <use href="#sheet-leaf" transform="translate(72 137) scale(0.95)" />
        <use href="#sheet-leaf" transform="translate(54 147) rotate(-79) scale(0.82)" />
        <use href="#sheet-leaf" transform="translate(90 147) scale(-1 1) rotate(-79) scale(0.82)" />
      </g>
    </>
  );
}

/** The edge the bar's teeth leave behind, as a clip for the straight end of the sheet. */
function tearPath(depth: number) {
  const teeth = 22;
  const step = SHEET.width / teeth / 2;
  let path = `M0 ${SHEET.bendAt - 1}V${depth}`;
  for (let i = 1; i <= teeth * 2; i++) {
    path += `L${(i * step).toFixed(2)} ${depth + (i % 2 ? 1.8 : 0)}`;
  }
  return `${path}V${SHEET.bendAt - 1}Z`;
}

/** Shared by every sheet on the page. */
function SheetDefs() {
  return (
    <svg className="absolute size-0 font-sans" aria-hidden="true">
      <defs>
        <SheetArtwork />
        <linearGradient id="slot-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a2118" stopOpacity="0" />
          <stop offset="0.5" stopColor="#2a2118" stopOpacity="0.7" />
        </linearGradient>
        {/* The ink stops short of the paper, which leaves a bare torn edge. */}
        <clipPath id="tear-paper">
          <path d={tearPath(TEAR_AT)} />
        </clipPath>
        {/* The rest of the straight end is behind the printer, out of reach. */}
        <clipPath id="sheet-reach">
          <rect width={SHEET.width} height={BAR_AT} />
        </clipPath>
        <clipPath id="tear-ink">
          <path d={tearPath(TEAR_AT - 1.4)} />
        </clipPath>
      </defs>
    </svg>
  );
}

/** A window on the bend. Its contents use the sheet's own coordinates. */
function SliceWindow({
  index,
  print,
  color,
  children,
}: {
  index: number;
  print?: string;
  color?: Color;
  children: ReactNode;
}) {
  const slice = slices[index];

  return (
    <g
      data-slice={index}
      data-print={print}
      transform={sliceTransform(slice)}
      fill={color && sliceFill(color, slice)}
    >
      {/* A nested svg clips to its own box. */}
      <svg
        width={SHEET.width}
        height={slice.height}
        viewBox={`0 ${slice.from} ${SHEET.width} ${slice.height}`}
      >
        {children}
      </svg>
    </g>
  );
}

type SheetHandle = { eject: () => void };

function Sheet({
  ref,
  blockColor,
  onTear,
  onGone,
}: {
  ref?: Ref<SheetHandle>;
  blockColor: Color;
  onTear: () => void;
  onGone: () => void;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const rippable = useRef<ReturnType<typeof makeRippable>>(null);
  const callbacks = useRef({ onTear, onGone });

  useEffect(() => {
    callbacks.current = { onTear, onGone };
  });

  useEffect(() => {
    if (!layerRef.current) return;
    const current = makeRippable(layerRef.current, {
      onTear: () => callbacks.current.onTear(),
      onGone: () => callbacks.current.onGone(),
      colors: { paper: PAPER, block: blockColor, ink: INK },
    });
    rippable.current = current;
    return () => current.destroy();
  }, [blockColor]);

  useImperativeHandle(ref, () => ({ eject: () => rippable.current?.eject() }), []);

  const straight = slices.length - 1;
  const colors = { paper: PAPER, block: blockColor, ink: INK };

  return (
    <div
      ref={layerRef}
      className={`${styles.sheet} group absolute inset-0 origin-top-left cursor-grab touch-none select-none data-[held]:cursor-grabbing data-[loose]:z-20`}
    >
      <svg
        viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
        className={`${styles.rattle} h-full w-full overflow-visible font-sans`}
        aria-hidden="true"
      >
        {PASSES.map((print) =>
          slices.map(({ from }, index) => (
            <SliceWindow key={print + from} index={index} print={print} color={colors[print]}>
              <g data-tear={index === straight ? (print === "paper" ? "paper" : "ink") : undefined}>
                <use
                  href={`#sheet-${print}`}
                  className={`${styles.feed} ${print === "paper" && index !== straight ? "pointer-events-auto" : ""}`}
                />
              </g>
            </SliceWindow>
          )),
        )}
        {/* Shade where the sheet meets the slot; it stays put while the sheet moves. */}
        <g className="transition-opacity duration-200 group-data-[loose]:opacity-0">
          <SliceWindow index={straight}>
            <rect
              y={slices[straight].from}
              width={SHEET.width}
              height={slices[straight].height}
              fill="url(#slot-shade)"
              data-tear="paper"
              className={styles.shadow}
            />
          </SliceWindow>
        </g>
        <SliceWindow index={straight}>
          <g clipPath="url(#sheet-reach)">
            <use
              href="#sheet-paper"
              fill="transparent"
              className={`${styles.feed} pointer-events-auto`}
            />
          </g>
        </SliceWindow>
      </svg>
    </div>
  );
}

/** Cream by day, graphite by night. Both load, so switching themes is instant. */
function PrinterImage({
  light,
  dark,
  alt,
  className = "",
  style,
  preload = false,
}: {
  light: StaticImageData;
  dark: StaticImageData;
  alt: string;
  className?: string;
  style: CSSProperties;
  preload?: boolean;
}) {
  const props = {
    unoptimized: true,
    decoding: "sync",
    preload,
    loading: preload ? undefined : ("eager" as const),
  } as const;

  // Keep the rattle on a persistent layer. Showing a previously hidden image
  // would otherwise start its animation again on every theme change.
  return (
    <div data-replay style={style} className={`${layer} ${styles.rattle} ${className}`}>
      <Image {...props} src={light} alt={alt} className="h-auto w-full dark:hidden" />
      <Image {...props} src={dark} alt={alt} className="hidden h-auto w-full dark:block" />
    </div>
  );
}

/**
 * A printer whose sheet can be pulled off, after which it prints another.
 * Set the size with a width or a height; the proportions are fixed.
 */
export function Printer404({ className }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const newestRef = useRef<SheetHandle>(null);
  // Sheets on the page, oldest first. Only the last one is still in the printer.
  const [sheets, setSheets] = useState([0]);
  const newest = sheets[sheets.length - 1];

  // A quick tap or the Enter key is over too soon to see, so hold the key down briefly.
  const [isPressed, setIsPressed] = useState(false);
  useEffect(() => {
    if (!isPressed) return;
    const release = setTimeout(() => setIsPressed(false), 130);
    return () => clearTimeout(release);
  }, [isPressed]);

  function press() {
    setIsPressed(true);
    newestRef.current?.eject();
  }

  // The new sheet animates as it mounts; the printer and shadow start over with it.
  useEffect(() => {
    if (newest === 0) return;
    const parts = rootRef.current?.querySelectorAll<HTMLElement>("[data-replay]") ?? [];
    for (const part of parts) part.style.animation = "none";
    void rootRef.current?.offsetWidth;
    for (const part of parts) part.style.animation = "";
  }, [newest]);

  return (
    <div
      ref={rootRef}
      className={`pointer-events-none relative aspect-[888/1130] ${className}`}
    >
      <SheetDefs />
      {/* A shadow can't show on a black page, so dark mode lights the floor a little. */}
      <Image
        src={lightPool}
        alt=""
        unoptimized
        className={`${layer} hidden opacity-20 dark:block`}
        style={place(-409.0, 563.0, 1728.0)}
      />
      <div className="absolute inset-0 opacity-50 dark:opacity-85">
        <Image
          src={printerShadow}
          alt=""
          unoptimized
          loading="eager"
          className={layer}
          style={place(-345.0, 637.0, 1524.0)}
        />
        <Image
          src={sheetShadow}
          alt=""
          unoptimized
          loading="eager"
          data-replay
          className={`${layer} opacity-60 ${styles.shadow}`}
          style={place(-289.0, 687.0, 1166.0)}
        />
      </div>
      {/* The sheet slides between the whole printer and a copy of its front half.
          Both decode in sync, so the shadow never shows up without the printer. */}
      <PrinterImage
        light={printer}
        dark={printerDark}
        alt="A small desktop printer with a sheet of paper that says “404.”"
        style={place(0.0, 504.0, 888.0)}
        preload
      />
      {sheets.map((id) => (
        <Sheet
          key={id}
          ref={id === newest ? newestRef : undefined}
          blockColor={BLOCK_COLORS[id % BLOCK_COLORS.length]}
          onTear={() => setSheets((all) => [...all.slice(-MAX_LOOSE_SHEETS), id + 1])}
          onGone={() => setSheets((all) => all.filter((other) => other !== id))}
        />
      ))}
      <PrinterImage
        light={printerFront}
        dark={printerFrontDark}
        alt=""
        className="z-10"
        style={place(52.0, 544.0, 836.0)}
        preload
      />
      {/* A press only sinks the key. The light is kept for keyboard focus, in place of a ring. */}
      <button
        type="button"
        aria-label="Print another sheet"
        data-pressed={isPressed || undefined}
        onKeyDown={(event) => {
          if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
        }}
        onClick={press}
        className="peer pointer-events-auto absolute z-10 -skew-y-[13deg] outline-none [-webkit-tap-highlight-color:transparent]"
        style={{ ...place(566, 692, 210), height: "7.2%" }}
      />
      <PrinterImage
        light={buttonPressed}
        dark={buttonPressedDark}
        alt=""
        className="z-10 opacity-0 transition-opacity duration-150 peer-active:opacity-100 peer-active:duration-0 peer-data-[pressed]:opacity-100 peer-data-[pressed]:duration-0"
        style={place(456, 558, 440)}
      />
      <PrinterImage
        light={buttonLit}
        dark={buttonLitDark}
        alt=""
        className="z-10 opacity-0 transition-opacity duration-200 peer-focus-visible:opacity-100"
        style={place(456, 558, 440)}
      />
      <PrinterImage
        light={buttonLitPressed}
        dark={buttonLitPressedDark}
        alt=""
        className="z-10 opacity-0 transition-opacity duration-150 peer-[:focus-visible:active]:opacity-100 peer-[:focus-visible:active]:duration-0 peer-[:focus-visible[data-pressed]]:opacity-100 peer-[:focus-visible[data-pressed]]:duration-0"
        style={place(456, 558, 440)}
      />
    </div>
  );
}
