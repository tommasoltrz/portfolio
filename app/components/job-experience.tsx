"use client";

import { IconArrowRight, IconPlus } from "@tabler/icons-react";
import { useId, useState, type ReactNode } from "react";
import { iconProps } from "./icon-props";

export interface JobBullet {
  /** Bold lead-in, rendered in the foreground colour. */
  lead: string;
  /** Remainder of the bullet; may contain links. Start with a leading space. */
  body: ReactNode;
}

interface JobExperienceProps {
  role: string;
  company: string;
  /** Optional company URL. When set, the company name renders as a link. */
  companyUrl?: string;
  timeFrame: string;
  /** Short blurb shown in the collapsed header. Keep it link-free. */
  summary: ReactNode;
  /** Paragraph revealed when the row is expanded. */
  intro: ReactNode;
  bullets: JobBullet[];
  current?: boolean;
  defaultOpen?: boolean;
}

export function JobExperience({
  role,
  company,
  companyUrl,
  timeFrame,
  summary,
  intro,
  bullets,
  current = false,
  defaultOpen = false,
}: JobExperienceProps) {
  const [open, setOpen] = useState(defaultOpen);
  const triggerId = useId();
  const panelId = useId();

  return (
    <div className="border-b border-separator">
      {/* The toggle button stretches over the whole row via its ::after overlay,
          so the company link can sit outside it (links can't nest in buttons)
          and is lifted above the overlay with z-10. */}
      <div className="group relative py-6">
        <div className="flex items-baseline justify-between gap-6">
          <div className="flex flex-wrap items-center gap-x-[11px] gap-y-1.5 text-base font-medium text-foreground">
            <h3 className="m-0">
              <button
                type="button"
                id={triggerId}
                aria-label={`${role} at ${company}`}
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((v) => !v)}
                className="cursor-pointer text-left after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
              >
                {role}
              </button>
            </h3>
            <span aria-hidden className="font-normal text-muted-foreground/40">
              /
            </span>
            {companyUrl ? (
              <a
                href={companyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="relative z-10 font-medium text-primary no-underline"
              >
                {company}
              </a>
            ) : (
              <span className="text-primary">{company}</span>
            )}
            {current && (
              <span className="rounded-full border border-separator px-2.5 py-1 font-roboto-mono text-label font-medium uppercase leading-none tracking-[0.12em] text-muted-foreground">
                Current
              </span>
            )}
          </div>
          <span className="flex flex-none items-center gap-[18px]">
            <span className="font-roboto-mono text-meta font-medium leading-none tracking-[0.04em] text-muted-foreground/60">
              {timeFrame}
            </span>
            <IconPlus
              {...iconProps}
              className={`flex-none transition-[color,transform] duration-200 ease-out motion-reduce:transition-none ${
                open
                  ? "rotate-45 text-foreground"
                  : "text-muted-foreground/50 group-has-[button:focus-visible]:text-foreground [@media(hover:hover)]:group-has-[button:hover]:text-foreground"
              }`}
            />
          </span>
        </div>
        <p className="mt-2.5 max-w-[700px] text-body text-muted-foreground">
          {summary}
        </p>
      </div>
      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        {/* overflow-hidden gives the grid item an automatic min-height of 0 so
            the 0fr row can collapse it fully; padding lives on the inner box so
            it gets clipped along with the content. */}
        <div className="overflow-hidden">
          <div className="max-w-[720px] pb-7 pt-0.5">
            <p className="mb-5 text-body text-muted-foreground">
              {intro}
            </p>
            <p className="mb-4 font-roboto-mono text-label font-medium uppercase tracking-[0.16em] text-muted-foreground/45">
              Key initiatives
            </p>
            <ul className="flex flex-col gap-3.5">
              {bullets.map((bullet, i) => (
                <li
                  key={i}
                  className="flex gap-[13px] text-body text-muted-foreground/90 dark:text-muted-foreground/75"
                >
                  <IconArrowRight
                    {...iconProps}
                    className="mt-1 flex-none text-primary"
                  />
                  <span>
                    <strong className="font-medium text-foreground">
                      {bullet.lead}
                    </strong>
                    {bullet.body}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
