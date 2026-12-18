"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Section } from "./section";

const REFRESH_INTERVAL = 60_000;

interface SpotifyData {
  title: string;
  artist: string;
  albumImageUrl: string;
  songUrl: string;
}

export function SpotifyNowPlaying() {
  // undefined while loading the first time, null when no track is available.
  const [data, setData] = useState<SpotifyData | null>();

  useEffect(() => {
    let timer: number;
    let nextRefresh = 0;
    let refreshing = false;
    const controller = new AbortController();

    function scheduleRefresh() {
      window.clearTimeout(timer);
      if (document.hidden || refreshing || controller.signal.aborted) return;
      timer = window.setTimeout(refresh, Math.max(0, nextRefresh - Date.now()));
    }

    async function refresh() {
      if (document.hidden) return;
      refreshing = true;
      try {
        const res = await fetch("/api/spotify", { signal: controller.signal });
        const track = res.ok ? await res.json() : null;
        setData(track?.songUrl ? track : null);
      } catch {
        if (controller.signal.aborted) return;
        setData(null);
      }
      refreshing = false;
      nextRefresh = Date.now() + REFRESH_INTERVAL;
      scheduleRefresh();
    }

    scheduleRefresh();
    document.addEventListener("visibilitychange", scheduleRefresh);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", scheduleRefresh);
    };
  }, []);

  if (data === null) return null;
  return (
    <Section title="Recently played" bodyClassName="pt-6">
      {data ? (
        <Track data={data} />
      ) : (
        <div className="flex items-center gap-[18px]">
          <div className="w-[74px] h-[74px] bg-accent animate-pulse motion-reduce:animate-none rounded-md" />
          <div className="flex flex-col gap-2">
            <div className="w-40 h-4 bg-accent animate-pulse motion-reduce:animate-none rounded" />
            <div className="w-24 h-3 bg-accent animate-pulse motion-reduce:animate-none rounded" />
          </div>
        </div>
      )}
    </Section>
  );
}

function Track({ data }: { data: SpotifyData }) {
  return (
    <a
      href={data.songUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex w-fit items-center gap-[18px] no-underline group"
    >
      {data.albumImageUrl && (
        <Image
          src={data.albumImageUrl}
          alt={`${data.title} album art`}
          width={74}
          height={74}
          className="flex-none rounded-md shadow-sm"
          unoptimized
        />
      )}
      <div className="flex min-w-0 flex-col">
        <span className="text-lg font-medium text-foreground transition-colors group-hover:text-primary">
          {data.title}
        </span>
        <span className="mt-1 text-sm text-muted-foreground/70">
          {data.artist}
        </span>
      </div>
    </a>
  );
}
