import { IconBrandGithub, IconBrandLinkedin, IconMail } from "@tabler/icons-react";
import { Tooltip } from "@/components/ui/tooltip";
import { iconProps } from "./icon-props";

const links = [
  {
    href: "https://www.linkedin.com/in/tommaso-laterza/",
    icon: IconBrandLinkedin,
    label: "LinkedIn",
  },
  {
    href: "mailto:tommasoltrz@gmail.com",
    icon: IconMail,
    label: "Email",
  },
  {
    href: "https://github.com/tommasoltrz",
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
            rel={href.startsWith("mailto") ? undefined : "noopener noreferrer"}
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
