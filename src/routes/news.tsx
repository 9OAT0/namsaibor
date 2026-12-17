import { Await, Link, createFileRoute } from '@tanstack/react-router'
import { Suspense } from 'react'
import { z } from 'zod'
import { PageBand } from '~/components/River'
import { SourceLine } from '~/components/Source'
import { getFeed } from '~/water/feed'
import { formatDate, isSummarized, water, type Source } from '~/water/water'

const FILTERS = [
  { kind: undefined, label: 'ทั้งหมด' },
  { kind: 'official', label: 'เอกสารทางการ' },
  { kind: 'news', label: 'ข่าว' },
] as const

export const Route = createFileRoute('/news')({
  validateSearch: z.object({
    kind: z.enum(['official', 'news']).optional().catch(undefined),
  }),
  loader: () => ({ feed: getFeed().catch(() => undefined) }),
  staleTime: 10 * 60 * 1000,
  head: () => ({ meta: [{ title: 'ข่าวและเอกสาร | น้ำใสบ่' }] }),
  component: News,
})

function News() {
  const { kind } = Route.useSearch()
  const { feed } = Route.useLoaderData()
  const events = water.events.filter(
    (event) => !kind || water.sources[event.source].kind === kind,
  )

  return (
    <>
      <PageBand>
        <h1 className="text-5xl leading-tight">ข่าวและเอกสาร</h1>
      </PageBand>
      <div className="wrap max-w-3xl space-y-8 py-6">
        <div className="flex flex-wrap gap-x-6">
          {FILTERS.map((filter) => (
            <Link
              key={filter.label}
              to="/news"
              search={{ kind: filter.kind }}
              data-on={filter.kind === kind}
              className="tab"
            >
              {filter.label}
            </Link>
          ))}
        </div>
        <section className="sheet space-y-2">
          <h2 className="text-2xl">ข่าวล่าสุดจากต้นทาง</h2>
          <p className="text-sm text-muted">เว็บดึงหัวข้อเอง ยังไม่ได้ตรวจหรือรวมในแผนที่</p>
          <Suspense fallback={<p>กำลังดึงข่าว</p>}>
            <Await promise={feed}>{(data) => <LatestNews data={data} kind={kind} />}</Await>
          </Suspense>
        </section>
        <h2 className="text-2xl">ที่สรุปแล้ว</h2>
        <ol className="divide-y border-t-2 border-t-ink">
          {events.map((event) => (
            <li key={event.date + event.title} className="space-y-1 py-5">
              <p className="text-sm text-muted">
                {event.date} · {event.place}
              </p>
              <h3 className="text-lg font-semibold">
                {event.title}
                {event.pending && <span className="text-watch"> (รอผล)</span>}
              </h3>
              <p>{event.detail}</p>
              <SourceLine source={water.sources[event.source]} />
            </li>
          ))}
        </ol>
      </div>
    </>
  )
}

function LatestNews({
  data,
  kind,
}: {
  data: Awaited<ReturnType<typeof getFeed>> | undefined
  kind?: Source['kind']
}) {
  if (!data) return <p>ดึงข่าวไม่ได้ในตอนนี้</p>
  const items = data.items
    .filter((i) => (!kind || i.kind === kind) && !isSummarized(i.url))
    .slice(0, 8)
  return (
    <>
      {items.length === 0 && <p>ไม่พบข่าวที่ยังไม่ได้สรุป</p>}
      <ul className="divide-y">
        {items.map((item) => (
          <li key={item.url} className="py-2">
            <a href={item.url} target="_blank" rel="noreferrer" className="link font-medium">
              {item.title}
            </a>
            <p className="text-sm text-muted">
              {formatDate(item.date)} · {item.publisher}
            </p>
          </li>
        ))}
      </ul>
      {data.failed.length > 0 && (
        <p className="text-sm text-watch">ดึงข้อมูลใหม่ไม่ได้: {data.failed.join(' ')}</p>
      )}
    </>
  )
}
