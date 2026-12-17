import { Await, Link, createFileRoute } from '@tanstack/react-router'
import { Suspense, type FormEvent } from 'react'
import { z } from 'zod'
import { DistrictMap } from '~/components/DistrictMap'
import { DistrictSummary } from '~/components/DistrictSummary'
import { DrinkingNote } from '~/components/DrinkingNote'
import { RiverArt } from '~/components/River'
import { SedimentIcon, StatusBadge, StatusIcon } from '~/components/Status'
import { getFeed } from '~/water/feed'
import {
  MEDIA,
  MEDIUM_LABEL,
  STALE_LABEL,
  ZONES,
  findDistrict,
  formatMonth,
  isStale,
  isSummarized,
  summarize,
  ubonDistricts,
  water,
  type District,
  type Medium,
  type Status,
  type Zone,
} from '~/water/water'

const searchSchema = z.object({
  zone: z.enum(ZONES).optional().catch(undefined),
  medium: z.enum(MEDIA).optional().catch(undefined),
  district: z.string().optional().catch(undefined),
})

const ZONE_LABEL: Record<Zone, string> = {
  ubon: 'อุบลฯ',
  upstream: 'เหนือน้ำ',
}

const overview = MEDIA.map((medium) => {
  const known = ubonDistricts.filter((d) => summarize(d, medium).status !== 'no-data')
  const status: Status =
    (['exceeds', 'within'] as const).find((s) =>
      known.some((d) => summarize(d, medium).status === s),
    ) ?? 'no-data'
  const flagged = known.filter((d) => summarize(d, medium).status === status)
  return {
    label: MEDIUM_LABEL[medium],
    status,
    months: [
      ...new Set(known.flatMap((d) => summarize(d, medium).checks.map((c) => c.month))),
    ].sort(),
    detail:
      status === 'within'
        ? `ทุกจุดที่ตรวจใน ${known.length} อำเภอ`
        : flagged.map((d) => d.name).join(' '),
    note: medium === 'sediment' ? 'มาตรฐานนี้ปกป้องสัตว์หน้าดิน ไม่ใช่เกณฑ์สุขภาพคน' : undefined,
  }
})

export const Route = createFileRoute('/')({
  validateSearch: searchSchema,
  loader: () => ({ feed: getFeed().catch(() => undefined) }),
  staleTime: 10 * 60 * 1000,
  component: Home,
})

function Home() {
  const query = Route.useSearch()
  const { feed } = Route.useLoaderData()
  const navigate = Route.useNavigate()
  const selected = findDistrict(query.district)
  const zone = query.zone ?? selected?.zone ?? 'ubon'
  const medium = query.medium ?? 'water'
  const districts = water.districts.filter((d) => d.zone === zone)

  function openDistrict(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const districtId = new FormData(event.currentTarget).get('district')
    if (typeof districtId === 'string' && districtId) {
      navigate({ to: '/district/$districtId', params: { districtId } })
    }
  }

  return (
    <>
      <header className="relative isolate pt-8 pb-40 text-white lg:pt-14 lg:pb-16">
        <RiverArt />
        <div className="wrap space-y-6">
          <h1 className="text-[2rem] leading-tight sm:text-5xl sm:leading-tight lg:text-[3.5rem]">
            น้ำใกล้บ้านคุณ
            <br />
            เคยตรวจโลหะหนักหรือยัง?
          </h1>
          <form onSubmit={openDistrict} className="flex w-full max-w-md gap-2">
            <select
              name="district"
              required
              defaultValue=""
              aria-label="เลือกอำเภอ"
              className="field min-w-0 flex-1"
            >
              <option value="" disabled>เลือกอำเภอของคุณ</option>
              {ubonDistricts.toSorted((a, b) => a.name.localeCompare(b.name, 'th')).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            <button className="min-h-12 rounded-sm bg-hat px-6 font-semibold whitespace-nowrap text-[#1b1e26]">
              ดูผล
            </button>
          </form>
          <p className="max-w-md text-sm">
            ภาพวาดแม่น้ำสองสีที่โขงเจียม โขงสีปูน มูลสีคราม สีของน้ำไม่ได้บอกว่ามีสารหนู
          </p>
        </div>
      </header>

      <div className="wrap space-y-14 py-10">
        <section className="space-y-4">
          <h2 className="text-3xl">ผลล่าสุดที่มีของอุบลฯ</h2>
          <dl className="divide-y border-y-2 border-y-ink">
            {overview.map(({ label, status, months, detail, note }) => (
              <div key={label} className="grid gap-x-6 py-5 md:grid-cols-[12rem_1fr]">
                <dt className="text-lg font-semibold">{label}</dt>
                <dd>
                  <p className="font-display text-3xl [&>span]:font-medium [&_svg]:size-6"><StatusBadge status={status} /></p>
                  <p className="mt-1 text-lg">{detail}</p>
                  {note && <p className="text-sm text-muted">{note}</p>}
                  {months.length > 0 && (
                    <p className="text-sm text-muted">
                      ตรวจ {[...new Set([months[0], months[months.length - 1]])].map(formatMonth).join(' ถึง ')}
                      {isStale(months[0]) && <strong className="text-watch"> · บางผล{STALE_LABEL}</strong>}
                    </p>
                  )}
                </dd>
              </div>
            ))}
            <div className="grid gap-x-6 py-5 md:grid-cols-[12rem_1fr]">
              <dt className="text-lg font-semibold">ปลาและน้ำประปา</dt>
              <dd>
                <p className="font-display text-3xl [&>span]:font-medium [&_svg]:size-6"><StatusBadge status="no-data" /></p>
                <p className="mt-1 text-lg">ไม่ได้แปลว่าปลอดภัย</p>
              </dd>
            </div>
          </dl>
          <DrinkingNote />
          <Suspense>
            <Await promise={feed}>{(data) => <NewNotice items={data?.items ?? []} />}</Await>
          </Suspense>
        </section>

        <section className="space-y-4">
          <h2 className="text-3xl">แตะอำเภอเพื่อดูผล</h2>
          <div className="flex flex-wrap justify-between gap-x-10 gap-y-1">
            <div className="flex gap-5">
              {ZONES.map((z) => (
                <Link
                  key={z}
                  to="/"
                  search={{ medium, zone: z }}
                  resetScroll={false}
                  data-on={z === zone}
                  className="tab"
                >
                  {ZONE_LABEL[z]}
                </Link>
              ))}
            </div>
            <div className="flex gap-5">
              {MEDIA.map((m) => (
                <Link
                  key={m}
                  to="/"
                  search={{ zone, medium: m, district: query.district }}
                  resetScroll={false}
                  data-on={m === medium}
                  className="tab"
                >
                  {MEDIUM_LABEL[m]}
                </Link>
              ))}
            </div>
          </div>
          <div className="grid items-start gap-6 md:grid-cols-[3fr_2fr]">
            <figure className="space-y-2">
              <DistrictMap
                zone={zone}
                districts={districts}
                medium={medium}
                selectedId={query.district}
              />
              <figcaption className="text-sm text-muted">
                {zone === 'ubon' ? (
                  <span className="flex flex-wrap gap-x-4 text-base text-ink">
                    <span><i className="mr-1.5 inline-block size-3 bg-within/60" />ไม่เกินเกณฑ์</span>
                    <span><i className="mr-1.5 inline-block size-3 bg-exceeds/60" />เกินเกณฑ์</span>
                    <span><i className="mr-1.5 inline-block size-3 bg-nodata/40" />ยังไม่มีข้อมูล</span>
                  </span>
                ) : (
                  <span className="flex flex-wrap gap-x-4 text-base text-ink">
                    <span><StatusIcon status="within" /> ไม่เกินเกณฑ์</span>
                    <span><StatusIcon status="exceeds" /> เกินเกณฑ์</span>
                  </span>
                )}
                {medium === 'water' && (
                  <span className="flex items-center gap-1.5 text-base text-ink">
                    <SedimentIcon /> ตะกอนดินเกินมาตรฐาน
                  </span>
                )}
                ผลเป็นของจุดตรวจในพื้นที่นั้น ไม่ใช่น้ำทั้งพื้นที่
              </figcaption>
            </figure>
            {selected && selected.zone === zone ? (
              <aside className="space-y-6">
                <h3 className="text-3xl">{selected.name}</h3>
                <DistrictSummary district={selected} />
                <Link
                  to="/district/$districtId"
                  params={{ districtId: selected.id }}
                  className="btn w-full"
                >
                  ดูรายละเอียด
                </Link>
              </aside>
            ) : (
              <DistrictList districts={districts} medium={medium} />
            )}
          </div>
        </section>
      </div>
    </>
  )
}

function NewNotice({ items }: { items: Awaited<ReturnType<typeof getFeed>>['items'] }) {
  const fresh = items.filter(
    (i) =>
      i.kind === 'official' &&
      i.isResult &&
      i.date > water.checkedOn &&
      !isSummarized(i.url),
  )
  if (fresh.length === 0) return null
  return (
    <p className="border-l-4 border-exceeds pl-3">
      <strong>มีผลตรวจทางการใหม่ {fresh.length} เรื่องที่ยังไม่รวมในผลนี้</strong>{' '}
      <Link to="/news" search={{ kind: 'official' }} className="link">
        อ่านผลตรวจ
      </Link>
    </p>
  )
}

function DistrictList({ districts, medium }: { districts: District[]; medium: Medium }) {
  const known = districts.filter((d) => summarize(d, medium).status !== 'no-data')
  return (
    <aside className="sheet">
      <h3 className="pb-2 text-lg font-semibold">มีผลตรวจ {known.length} จาก {districts.length} แห่ง</h3>
      <ul className="divide-y">
        {known.map((d) => (
          <li key={d.id}>
            <Link
              to="/district/$districtId"
              params={{ districtId: d.id }}
              className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 py-2 hover:underline"
            >
              <span>{d.name}</span>
              <StatusBadge status={summarize(d, medium).status} />
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  )
}
