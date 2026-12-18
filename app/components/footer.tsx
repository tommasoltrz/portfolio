import Link from "next/link";
import { displayEmail } from "@/lib/profile";

const navLink =
  "font-medium text-muted-foreground/60 transition-colors hover:text-primary focus-visible:text-primary";

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-[22px] gap-y-3.5 font-roboto-mono text-xs font-medium tracking-[0.1em] text-muted-foreground/60">
      <span className="normal-case tracking-[0.02em] text-muted-foreground/80">
        Drop me a line at{" "}
        <span className="whitespace-nowrap text-foreground">
          {displayEmail}
        </span>
      </span>
      <div className="flex items-center gap-[22px]">
        <Link href="/privacy" className={navLink}>
          Privacy
        </Link>
        <Link href="/cookies" className={navLink}>
          Cookies
        </Link>
         <span>© Portfolio {new Date().getFullYear()}</span>
      </div>
    </footer>
  );
}
