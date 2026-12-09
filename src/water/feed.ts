import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { MONTHS, type Source } from './water'

const CACHE_MS = 60 * 60 * 1000
const RETRY_MS = 5 * 60 * 1000
const MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000
const EPO12 = 'https://epo12.pcd.go.th'
const EPO12_PAGES = [1, 2, 3, 4]

type FeedItem = {
  title: string
  isResult: boolean
  url: string
  date: string
  publisher: string
  kind: Source['kind']
}

type Feed = {
  publisher: string
  load: () => Promise<FeedItem[]>
}

export function isOfficialResult(title: string): boolean {
  return (
    /ผล(การ)?(ตรวจ|วิเคราะห์)/.test(title) ||
    /\b(results?|showed|exceed(s|ed)?|within standard)\b/i.test(title)
  )
}

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', lt: '<', gt: '>', nbsp: ' ' }

function plainText(html: string) {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&(\w+);/g, (entity, name) => ENTITIES[name] ?? entity)
    .replace(/\s+/g, ' ')
    .trim()
}

async function request(url: string | URL) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) })
  if (!response.ok) throw new Error(`${response.status} from ${url}`)
  return response
}

export function parseThaiDate(text: string) {
  const [day, monthName, year = ''] = text.trim().split(/\s+/)
  const month = MONTHS.indexOf(monthName) + 1
  if (!month || !/^\d{2}$|^\d{4}$/.test(year)) throw new Error(`Unreadable date: ${text}`)
  const buddhistYear = year.length === 2 ? 2500 + Number(year) : Number(year)
  return z.iso
    .date()
    .parse(`${buddhistYear - 543}-${String(month).padStart(2, '0')}-${day.padStart(2, '0')}`)
}

async function loadEpo12Page(page: number): Promise<FeedItem[]> {
  const path = page === 1 ? '' : `/page/${page}`
  const html = await (await request(`${EPO12}/th/news/more/326${path}`)).text()
  const items = [
    ...html.matchAll(
      /<a href="th\/news\/detail\/(\d+)" class="caption"\s+title="([^"]*)"[\s\S]*?<span class="date">([^<]+)<\/span>/g,
    ),
  ].map(([, id, title, date]) => ({
    title: plainText(title),
    isResult: isOfficialResult(plainText(title)),
    url: `${EPO12}/th/news/detail/${id}`,
    date: parseThaiDate(date),
    publisher: 'สคพ.12',
    kind: 'official' as const,
  }))
  if (items.length === 0) throw new Error(`No news on สคพ.12 page ${page}`)
  return items
}

const postsSchema = z.array(
  z.object({
    date: z.string(),
    link: z.url({ protocol: /^https$/ }),
    title: z.object({ rendered: z.string() }),
  }),
)

async function loadPosts(
  endpoint: string,
  search: string,
  publisher: string,
  kind: Source['kind'],
): Promise<FeedItem[]> {
  const url = new URL(endpoint)
  url.searchParams.set('search', search)
  url.searchParams.set('per_page', '30')
  url.searchParams.set('_fields', 'date,link,title')
  const posts = postsSchema.parse(await (await request(url)).json())
  return posts.map((post) => ({
    title: plainText(post.title.rendered),
    isResult: isOfficialResult(plainText(post.title.rendered)),
    url: post.link,
    date: post.date.slice(0, 10),
    publisher,
    kind,
  }))
}

const FEEDS: Feed[] = [
  {
    publisher: 'สคพ.12',
    load: async () => {
      const pages = await Promise.all(EPO12_PAGES.map(loadEpo12Page))
      return pages.flat().filter((i) => /สารหนู|โลหะหนัก|แม่น้ำโขง|ตะกอนดิน/.test(i.title))
    },
  },
  {
    publisher: 'MRC',
    load: async () => {
      const posts = await loadPosts(
        'https://www.mrcmekong.org/wp-json/wp/v2/posts',
        'arsenic',
        'MRC',
        'official',
      )
      return posts.filter((i) => /arsenic|heavy metal|water quality/i.test(i.title))
    },
  },
  {
    publisher: 'สำนักข่าวชายขอบ',
    load: async () => {
      const posts = await loadPosts(
        'https://transbordernews.in.th/home/?rest_route=/wp/v2/posts',
        'สารหนู',
        'สำนักข่าวชายขอบ',
        'news',
      )
      return posts.filter((i) =>
        /โขง|อุบล|หนองคาย|บึงกาฬ|นครพนม|มุกดาหาร|จ\.เลย|จังหวัดเลย/.test(i.title),
      )
    },
  },
]

type Entry = { items: FeedItem[]; failed: boolean; refreshAt: number; pending?: Promise<void> }

const cache = new Map<string, Entry>()

function refresh({ publisher, load }: Feed, entry: Entry) {
  entry.pending ??= load()
    .then((items) => {
      entry.items = items
      entry.failed = false
      entry.refreshAt = Date.now() + CACHE_MS
    })
    .catch((error) => {
      console.error(`Feed failed: ${publisher}`, error)
      entry.failed = true
      entry.refreshAt = Date.now() + RETRY_MS
    })
    .finally(() => {
      entry.pending = undefined
    })
  return entry.pending
}

async function readFeed(feed: Feed) {
  const known = cache.get(feed.publisher)
  if (known) {
    if (known.refreshAt === 0) await known.pending
    else if (Date.now() > known.refreshAt) void refresh(feed, known)
    return known
  }
  const entry: Entry = { items: [], failed: false, refreshAt: 0 }
  cache.set(feed.publisher, entry)
  await refresh(feed, entry)
  return entry
}

export const getFeed = createServerFn({ method: 'GET' }).handler(async () => {
  const entries = await Promise.all(
    FEEDS.map(async (feed) => ({ ...(await readFeed(feed)), publisher: feed.publisher })),
  )
  const oldest = new Date(Date.now() - MAX_AGE_MS).toISOString().slice(0, 10)
  return {
    items: entries
      .flatMap((e) => e.items)
      .filter((i) => i.date >= oldest)
      .sort((a, b) => b.date.localeCompare(a.date)),
    failed: entries.filter((e) => e.failed).map((e) => e.publisher),
  }
})
