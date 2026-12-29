export const profile = {
  name: "Tommaso Laterza",
  url: "https://tommasolaterza.com/",
  image: "/profile-terracotta.webp",
  email: "hello@tommasolaterza.com",
  jobTitle: "Staff Frontend Engineer",
  employer: {
    name: "Stedi",
    url: "https://www.stedi.com",
  },
  linkedIn: "https://www.linkedin.com/in/tommaso-laterza/",
  github: "https://github.com/tommasoltrz",
} as const;

export const displayEmail = profile.email.replace("@", " [at] ");
