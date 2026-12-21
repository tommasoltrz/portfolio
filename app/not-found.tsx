import type { Metadata } from "next";
import { LazyPrinter404 } from "./components/lazy-printer-404";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <div className="-mx-4 flex justify-center overflow-x-clip px-4 sm:-mb-8 sm:-mt-8">
      <h1 className="sr-only">Page not found</h1>
      {/* On larger screens the height follows the window, so the header and
          footer stay in view without scrolling. */}
      <LazyPrinter404 className="w-[52%] sm:h-[clamp(190px,calc(100svh-440px),255px)] sm:w-auto" />
    </div>
  );
}
