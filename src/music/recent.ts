// What I've been listening to. Last.fm holds the history (Spotify, Apple Music
// etc. scrobble into it); Apple's public search supplies the ~30s previews.
//
// Set VITE_LASTFM_USER and VITE_LASTFM_KEY (see .env.example). The key ships
// to the browser; it only reads public data. Never put the shared secret here.

export interface Track {
  title: string
  artist: string
  url: string
  /** unix ms; null while it's playing right now */
  at: number | null
}

const USER = import.meta.env.VITE_LASTFM_USER as string | undefined
const KEY = import.meta.env.VITE_LASTFM_KEY as string | undefined

/** No account set up: dev shows sample tracks, production shows no player. */
export const isSample = !(USER && KEY) && import.meta.env.DEV

const SAMPLE: Track[] = [
  ['Veridis Quo', 'Daft Punk'],
  ['Genesis', 'Justice'],
  ['Midnight City', 'M83'],
  ['Nightcall', 'Kavinsky'],
  ['Feel Good Inc.', 'Gorillaz'],
  ['Windowlicker', 'Aphex Twin'],
  ['Teardrop', 'Massive Attack'],
  ['Resonance', 'HOME'],
  ['Shelter', 'Porter Robinson'],
  ['Let It Happen', 'Tame Impala'],
  ['Empire Ants', 'Gorillaz'],
  ['Sad Machine', 'Porter Robinson'],
  ['Harder, Better, Faster, Stronger', 'Daft Punk'],
  ['Notice', 'Moe Shop'],
  ['Little Dark Age', 'MGMT'],
  ['Goodbye To A World', 'Porter Robinson'],
  ['Virtual Insanity', 'Jamiroquai'],
  ['New Person, Same Old Mistakes', 'Tame Impala'],
  ['D.A.N.C.E.', 'Justice'],
  ['One More Time', 'Daft Punk'],
  ['On Melancholy Hill', 'Gorillaz'],
  ['After Dark', 'Mr.Kitty'],
  ['War Without Reason', 'Heaven Pierce Her'],
  ['Neverender', 'Justice'],
  ['Man of War', 'Radiohead'],
  ['make you mine', 'Madison Beer'],
  ['Dream Sweet in Sea Major', 'Miracle Musical'],
  ['Create', 'OVERWERK'],
  ['Daybreak', 'OVERWERK'],
  ['So Hï', 'KREAM'],
  ['the perfect pair', 'beabadoobee'],
  ["Who's Ready for Tomorrow", 'RAT BOY'],
  ['Step On Me', 'The Cardigans'],
  ['Bliss on Mushrooms', 'Infected Mushroom'],
  ['Iris', 'Goo Goo Dolls'],
  ['Teenage Dirtbag', 'Wheatus'],
  ['idontloveyouanymore', 'Puhf'],
  ['Let Me Down', 'MVCHI'],
  // a fan mashup: no preview exists, so the title links to the video instead
  ['its the first of the month X check it out (tiktok remix)', 'TheNight2On', 'https://www.youtube.com/watch?v=tjChkrSBaAo'],
].map(([title, artist, url]) => ({
  title,
  artist,
  url: url ?? `https://www.last.fm/music/${encodeURIComponent(artist)}/_/${encodeURIComponent(title)}`,
  at: null,
}))

interface LastfmTrack {
  name: string
  url: string
  artist: { '#text': string }
  date?: { uts: string }
  '@attr'?: { nowplaying?: string }
}

/** Newest first; repeats of the same song in a row are folded together. */
export async function recentTracks(limit = 10): Promise<Track[]> {
  if (isSample) return SAMPLE
  if (!USER || !KEY) return []
  const q = new URLSearchParams({
    method: 'user.getrecenttracks', user: USER, api_key: KEY, format: 'json', limit: String(limit),
  })
  const res = await fetch(`https://ws.audioscrobbler.com/2.0/?${q}`)
  if (!res.ok) throw new Error(`last.fm ${res.status}`)
  const raw = (await res.json())?.recenttracks?.track ?? []
  const list: LastfmTrack[] = Array.isArray(raw) ? raw : [raw]   // one track comes back bare
  return list
    .map((t) => ({
      title: t.name,
      artist: t.artist['#text'],
      url: t.url,
      at: t['@attr']?.nowplaying === 'true' || !t.date ? null : Number(t.date.uts) * 1000,
    }))
    .filter((t, i, all) => !i || !sameTrack(t, all[i - 1]))
}

export const sameTrack = (a?: Track, b?: Track) =>
  !!a && !!b && a.title === b.title && a.artist === b.artist

const plain = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '')

const previews = new Map<string, Promise<string | null>>()

/** URL of a preview clip, or null if Apple has no confident match. */
export function previewFor(t: Track): Promise<string | null> {
  const id = `${t.artist}\n${t.title}`
  let hit = previews.get(id)
  if (!hit) {
    hit = findPreview(t).catch(() => {
      previews.delete(id)   // a network failure may be retried
      return null
    })
    previews.set(id, hit)
  }
  return hit
}

async function findPreview(t: Track) {
  const q = new URLSearchParams({ term: `${t.artist} ${t.title}`, entity: 'song', limit: '10' })
  const res = await fetch(`https://itunes.apple.com/search?${q}`)
  if (!res.ok) throw new Error(`itunes ${res.status}`)
  const { results } = await res.json() as {
    results: { trackName: string; artistName: string; previewUrl?: string }[]
  }
  const title = plain(t.title)
  const artist = plain(t.artist)
  if (!title || !artist) return null
  // wrong song is worse than no song: both names have to line up. The exact
  // title wins over longer ones, which may be sped-up or live versions.
  const fits = results.filter((r) =>
    r.previewUrl && plain(r.artistName).includes(artist) && plain(r.trackName).startsWith(title))
  const match = fits.find((r) => plain(r.trackName) === title) ?? fits[0]
  return match?.previewUrl ?? null
}
