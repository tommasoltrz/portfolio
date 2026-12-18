import type { Metadata } from "next";
import { profile } from "./profile";

type PageMetadata = {
  path: string;
  title: string;
  description: string;
  image?: { url: string; width: number; height: number; alt: string };
};

export function createPageMetadata({
  path,
  title,
  description,
  image,
}: PageMetadata): Metadata {
  const images = image ? [image] : undefined;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: profile.name,
      url: path,
      title,
      description,
      images,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      images,
    },
  };
}
