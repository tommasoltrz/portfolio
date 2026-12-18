import Image from "next/image";
import { createPageMetadata } from "@/lib/metadata";
import { profile } from "@/lib/profile";
import { JobExperience } from "./components/job-experience";
import { SpotifyNowPlaying } from "./components/spotify-now-playing";
import { SkillCategory } from "./components/skill-category";
import { ExpertiseArea } from "./components/expertise-area";
import { Section } from "./components/section";
import { SideProject } from "./components/side-project";

const title = `${profile.name} — ${profile.jobTitle}`;

export const metadata = createPageMetadata({
  path: "/",
  title,
  description: `I’m a ${profile.jobTitle} at ${profile.employer.name}. I specialize in frontend architecture and design systems, building web platforms with React, Next.js, and TypeScript.`,
  image: {
    url: "/social-preview.png",
    width: 1200,
    height: 630,
    alt: title,
  },
});

const profilePage = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  url: profile.url,
  name: profile.name,
  mainEntity: {
    "@type": "Person",
    name: profile.name,
    url: profile.url,
    image: new URL(profile.image, profile.url).href,
    jobTitle: profile.jobTitle,
    worksFor: {
      "@type": "Organization",
      ...profile.employer,
    },
    sameAs: [profile.linkedIn, profile.github],
    knowsAbout: [
      "Frontend architecture",
      "Design systems",
      "Technical leadership",
      "React",
      "React Server Components",
      "Next.js",
      "TypeScript",
      "Web accessibility",
    ],
  },
};

function CompanyLink({
  href,
  logo,
  darkLogo,
  logoClassName = "",
  children,
}: {
  href: string;
  logo: string;
  darkLogo?: string;
  logoClassName?: string;
  children: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="whitespace-nowrap"
    >
      <span
        className={`mr-[5px] inline-block size-[18px] overflow-hidden rounded-[4px] align-[-3px] ${logoClassName}`}
      >
        <Image
          src={logo}
          alt=""
          width={18}
          height={18}
          unoptimized
          className={darkLogo ? "dark:hidden" : undefined}
        />
        {darkLogo && (
          <Image
            src={darkLogo}
            alt=""
            width={18}
            height={18}
            unoptimized
            className="hidden dark:block"
          />
        )}
      </span>
      {children}
    </a>
  );
}

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(profilePage).replace(/</g, "\\u003c"),
        }}
      />
      <div className="flex flex-col gap-4 [&>p]:text-intro">
        <p className="max-w-[42rem]">
          Hi 👋 I&apos;m a software engineer moving pixels in the world wide
          web.
        </p>
        <p className="max-w-[42rem]">
          I build and lead web platforms at scale. I specialize in frontend
          architecture and design systems, and work best at the intersection of
          design and engineering.
        </p>
        <p>
          A decade across the{" "}
          <CompanyLink
            href="https://www.arduino.cc"
            logo="/companies/arduino.png"
            logoClassName="bg-[#00979d] p-px"
          >
            Arduino
          </CompanyLink>{" "}
          ecosystem,{" "}
          <CompanyLink href="https://www.frogdesign.com" logo="/companies/frog.png">
            frog design
          </CompanyLink>
          ,{" "}
          <CompanyLink
            href="https://www.lastminute.com"
            logo="/companies/lastminute.png"
          >
            lastminute.com
          </CompanyLink>
          ,{" "}
          <span className="whitespace-nowrap">
            and now{" "}
            <CompanyLink
              href={profile.employer.url}
              logo="/companies/stedi-reversed.svg"
              darkLogo="/companies/stedi.png"
              logoClassName="bg-[#183657] dark:bg-transparent"
            >
              {profile.employer.name}
            </CompanyLink>
            .
          </span>
        </p>
        <p className="max-w-[42rem]">
          Always happy to chat about interesting projects and opportunities.
        </p>
      </div>

      <Section title="Experience" hint="Expand for details">
          <JobExperience
            role={profile.jobTitle}
            company={profile.employer.name}
            companyUrl={profile.employer.url}
            timeFrame="2026"
            current
            summary="Building the web product for the world's only API-first healthcare clearinghouse with React, Next.js, and TypeScript."
            intro="Stedi is a programmable healthcare clearinghouse: modern APIs for eligibility checks, claims, and ERAs that let healthcare technology companies exchange X12 HIPAA transactions with payers without dealing with EDI or carrier-specific connectivity."
            bullets={[
              {
                lead: "Web product:",
                body: " Building foundational features in Stedi's Next.js and TypeScript application, working from Figma designs alongside design, product, and backend engineering.",
              },
              {
                lead: "Design language system:",
                body: " Contributing reusable, responsive, accessible React components to the shared design language.",
              },
            ]}
          />

          <JobExperience
            role="Lead Product Engineer"
            company="Lastminute.com"
            companyUrl="https://www.lastminute.com"
            timeFrame="2023 – 2026"
            summary="Led the Next.js / RSC re-platforming of weg.de and the company-wide Design System — A/B-validated work that lifted CTR 15% and conversion ~4% (peaking at 10%)."
            intro="lastminute.com is a European leader in the travel domain, operating a diverse ecosystem of sub-brands and web applications across multiple markets."
            bullets={[
              {
                lead: "Led the architectural re-platforming",
                body: (
                  <>
                    {" "}
                    of{" "}
                    <a
                      href="https://www.weg.de"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      weg.de
                    </a>{" "}
                    to a modern Next.js stack, replacing a legacy React monolith
                    with a RSC-driven architecture.
                  </>
                ),
              },
              {
                lead: "Primary lead for the new company-wide Design System:",
                body: " architected a Multi-brand Token System unifying dozens of white-label applications, and led hiring for dedicated design talent to bridge Figma and production code.",
              },
              {
                lead: "Measuring business impact:",
                body: " Partnered with data teams to monitor KPIs, conversion, and A/B tests — building internal dashboards (Grafana, GA, Sentry) to validate migrations and tie technical work to revenue.",
              },
            ]}
          />

          <JobExperience
            role="Senior Frontend Engineer"
            company="BOOM"
            companyUrl="https://www.linkedin.com/company/boom-imagestudio/"
            timeFrame="2022"
            summary="Built in-browser image-editing features for an automated visual-content platform at an early-stage startup."
            intro="BOOM was an Italian startup (Forbes 30 Under 30) building automated visual content management. The product was browser-based image editing; the company didn't survive, but the engineering problems were fun."
            bullets={[
              {
                lead: "In-browser image editing: ",
                body: "Built editing tools for manipulating large visual assets directly in the browser — the technical core of the product.",
              },
              {
                lead: "Standards & mentorship: ",
                body: "Set code-quality practices and mentored junior developers through a fast, high-pressure delivery cycle.",
              },
            ]}
          />

          <JobExperience
            role="Design Technologist"
            company="frog"
            companyUrl="https://www.frogdesign.com"
            timeFrame="2018 – 2022"
            summary="Delivered end-to-end frontend architecture and hi-fi prototypes for Fortune 500 clients; built scalable component libraries and token-driven design → dev handoffs."
            intro="frog is a global creative consultancy. I was a core member of a lean, cross-European engineering team (Munich/Milan/London) delivering digital products for Fortune 500 clients."
            bullets={[
              {
                lead: "End-to-End Product Delivery:",
                body: " Developed frontend architecture and high-fidelity functional prototypes for market leaders in the Automotive, Retail, and Insurance sectors, transitioning from conceptual design to production-ready code.",
              },
              {
                lead: "Technical Modernization & Recovery:",
                body: " Contributed to the technical rescue and revamp of a legacy codebase for a Major Telecommunications Provider, working alongside external consultants to re-architect the platform into a modern React application.",
              },
              {
                lead: "Design Systems Advocacy:",
                body: " Partnered with design teams to establish scalable component libraries, educating stakeholders on technical feasibility and token-driven structures to ensure seamless handoffs and developer-ready specifications.",
              },
              {
                lead: "Cross-Disciplinary Innovation:",
                body: " Collaborated directly with designers to bridge the gap between physical and digital, utilizing React, Angular, and Arduino to validate complex hardware-software integrations for emerging ventures.",
              },
            ]}
          />

          <JobExperience
            role="Design Technologist"
            company="Arduino"
            companyUrl="https://www.arduino.cc"
            timeFrame="2015 – 2018"
            summary="Core developer of Casa Jasmina, an open-source smart-home “Living Lab” created with Bruce Sterling, and author of docs & libraries used by thousands of makers."
            intro={
              <>
                Arduino is a global leader in open-source hardware and software.
                Here I was the core developer of{" "}
                <a
                  href="https://blog.arduino.cc/category/casajasmina/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Casa Jasmina
                </a>{" "}
                — a collaborative “Living Lab” for open-source smart home
                technology created with Bruce Sterling.
              </>
            }
            bullets={[
              {
                lead: "IoT Interface Development:",
                body: " Engineered web-based interfaces and communication layers for connected home devices, exploring the intersection of open-source hardware and human-centric digital control.",
              },
              {
                lead: "Educational Leadership & Open Source:",
                body: " Authored comprehensive technical documentation, libraries, and tutorials that enabled thousands of makers globally to build and scale their own connected objects.",
              },
              {
                lead: "Knowledge Design & Workshops:",
                body: " Led technical workshops at universities and corporate environments across Europe, educating diverse audiences on the practical implementation of IoT and smart-home ecosystems.",
              },
              {
                lead: "Technical Communication:",
                body: " Balanced engineering with technical writing to bridge the gap between complex hardware protocols and accessible developer experiences (DX), fostering a global community of innovators.",
              },
            ]}
          />
      </Section>

      <Section title="Areas of Expertise">
          <ExpertiseArea
            title="Technical Leadership"
            description="Setting architectural direction, mentoring engineers, and raising code-quality and delivery standards across teams."
          />
          <ExpertiseArea
            title="Fullstack & Architecture"
            description="Next.js & Node.js as foundations for performance, A/B testing, and long-term stability."
          />
          <ExpertiseArea
            title="Data-Informed Delivery"
            description="Working with data teams on KPIs, conversion, and A/B testing to ensure technical work moves business metrics."
          />
          <ExpertiseArea
            title="Design Systems & Tooling"
            description="Building and implementing design systems, and working closely with designers to speak a shared language between design and code."
          />
      </Section>

      <Section title="Side projects">
          <SideProject
            name="Stingray"
            description="VDR & AIS decoder for incident reconstruction"
            badges={["Web app"]}
            url="https://www.stingraynav.com/"
            icon="/projects/stingray.png"
          />
          <SideProject
            name="Anguria Studio"
            description="A set of utility apps for Mac"
            badges={["macOS", "Open source"]}
            url="https://anguria.studio/"
            icon="/projects/anguria-studio.png"
            iconClassName="mac-app-tile"
          />
      </Section>

      <Section title="How I build today">
          <SkillCategory
            category="Core Architecture"
            stack={["Next.js", "React", "RSC", "TypeScript", "Node.js"]}
          />
          <SkillCategory
            category="Design & UI"
            stack={[
              "Design Systems",
              "Storybook",
              "Figma",
              "a11y",
              "Radix UI",
            ]}
          />
          <SkillCategory
            category="State & Data"
            stack={["REST", "GraphQL", "TanStack Query", "Zustand"]}
          />
          <SkillCategory
            category="DevOps & Testing"
            stack={[
              "Docker",
              "GitHub Actions",
              "Cypress",
              "Grafana",
              "Sentry",
            ]}
          />
          <SkillCategory
            category="AI-Assisted Engineering"
            stack={["LLMs for coding, debugging, observability, delivery automation"]}
          />
      </Section>

      <Section title="Recently played" bodyClassName="pt-6">
          <SpotifyNowPlaying />
      </Section>
    </>
  );
}
