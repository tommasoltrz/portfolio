"use client";

import dynamic from "next/dynamic";

// Next includes the root not-found boundary on every route. Split the printer
// here so its script, styles and images load only when the boundary renders.
export const LazyPrinter404 = dynamic(() => import("./printer-404").then((m) => m.Printer404));
