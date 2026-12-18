export const runtime = "edge";

const TOKEN_ENDPOINT = "https://accounts.spotify.com/api/token";
const RECENTLY_PLAYED_ENDPOINT =
  "https://api.spotify.com/v1/me/player/recently-played?limit=1";

// Only the public track metadata is shared through the CDN.
const cacheHeaders = {
  "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
};

let token: { value: string; expiresAt: number } | undefined;

async function getAccessToken() {
  if (token && Date.now() < token.expiresAt) return token.value;

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;
  if (!clientId || !secret || !refreshToken) {
    throw new Error("Missing Spotify configuration");
  }

  const response = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${clientId}:${secret}`)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`Spotify token request failed (${response.status})`);
  }

  const { access_token, expires_in } = await response.json();
  if (!access_token) throw new Error("Missing Spotify access token");

  token = {
    value: access_token,
    expiresAt: Date.now() + (expires_in - 60) * 1000,
  };
  return token.value;
}

async function fetchTrack() {
  return fetch(RECENTLY_PLAYED_ENDPOINT, {
    headers: { Authorization: `Bearer ${await getAccessToken()}` },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
}

async function getRecentlyPlayed() {
  let response = await fetchTrack();
  if (response.status === 401) {
    token = undefined;
    response = await fetchTrack();
  }
  if (!response.ok) {
    if (response.status === 401) token = undefined;
    throw new Error(`Spotify track request failed (${response.status})`);
  }

  const { items } = await response.json();
  const track = items?.[0]?.track;
  const title = track?.name;
  const artist = track?.artists?.map((a: { name: string }) => a.name).join(", ");
  const albumImageUrl = track?.album?.images?.[0]?.url;
  const songUrl = track?.external_urls?.spotify;

  if (!title || !artist || !albumImageUrl || !songUrl) return null;
  return { title, artist, albumImageUrl, songUrl };
}

// Concurrent requests to a warm instance can share the same Spotify lookup.
let pending: ReturnType<typeof getRecentlyPlayed> | undefined;

export async function GET() {
  try {
    pending ??= getRecentlyPlayed().finally(() => {
      pending = undefined;
    });
    const track = await pending;
    return Response.json(track, { headers: cacheHeaders });
  } catch (error) {
    console.error(
      "Spotify unavailable",
      error instanceof Error ? error.message : "Unknown error"
    );
    return Response.json(
      { error: "Spotify unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
}
