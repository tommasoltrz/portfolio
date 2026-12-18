"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { profile } from "@/lib/profile";

export function Header() {
  const Name = usePathname() === "/" ? "h1" : "span";

  return (
    <header className="w-full flex justify-between items-center">
      <Link
        href="/"
        className="flex items-center gap-3 no-underline text-foreground hover:text-foreground sm:gap-4"
      >
        <Image
          src={profile.image}
          alt=""
          width={112}
          height={112}
          priority
          className="h-10 w-10 rounded-full bg-muted object-cover sm:h-12 sm:w-12"
        />
        <Name className="text-lg font-[550]">{profile.name}</Name>
      </Link>
    </header>
  );
}
