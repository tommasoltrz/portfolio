"use client";

import { IconBrandGithub, IconBrandLinkedin, IconMail } from "@tabler/icons-react";
import { Tooltip } from "@/components/ui/tooltip";
import { profile } from "@/lib/profile";
import { iconProps } from "./icon-props";

const links = [
  {
    href: profile.linkedIn,
    icon: IconBrandLinkedin,
    label: "LinkedIn",
  },
  {
    href: `mailto:${profile.email}`,
    icon: IconMail,
    label: "Email",
  },
  {
    href: profile.github,
    icon: IconBrandGithub,
    label: "GitHub",
  },
];

export function ContactMenu() {
  return (
    <div className="flex items-center gap-0.5">
      {links.map(({ href, icon: Icon, label }) => (
        <Tooltip key={label} content={label} side="top">
          <a
            href={href}
            target={href.startsWith("mailto") ? undefined : "_blank"}
            rel={href.startsWith("mailto") ? undefined : "me noopener noreferrer"}
            aria-label={label}
            data-umami-event={`${label} click`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground no-underline transition-[color,background-color,transform] duration-100 ease-out hover:bg-accent active:scale-90 hover:text-accent-foreground sm:h-9 sm:w-9"
          >
            <Icon {...iconProps} />
          </a>
        </Tooltip>
      ))}
    </div>
  );
}
