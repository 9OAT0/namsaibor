import { Await, Link, createFileRoute } from '@tanstack/react-router'
import { Suspense, type FormEvent } from 'react'
import { z } from 'zod'
import { DistrictMap } from '~/components/DistrictMap'
import { DistrictSummary } from '~/components/DistrictSummary'
import { DrinkingNote } from '~/components/DrinkingNote'
import { StatusBadge, StatusIcon } from '~/components/Status'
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
      <header className="-mt-px overflow-hidden bg-deep text-white">
        <div className="wrap space-y-5 pt-6 pb-8 sm:pt-10">
          <h1 className="text-[1.75rem] leading-tight font-bold sm:text-5xl sm:leading-tight">
            น้ำใกล้บ้านคุณ
            <br />
            เคยตรวจโลหะหนักหรือยัง?
          </h1>
          <form onSubmit={openDistrict} className="flex max-w-lg gap-2">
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
            <button className="min-h-11 rounded-lg bg-khong px-5 font-bold whitespace-nowrap text-[#10273b]">
              ดูผล
            </button>
          </form>
        </div>
        <svg viewBox="0 0 1200 70" preserveAspectRatio="none" className="-mb-px block h-12 w-full sm:h-16" aria-hidden="true">
          <path d="M0 52C260 70 420 8 700 22S1060 44 1200 0V70H0Z" className="fill-khong" />
          <path d="M0 44C240 62 430 34 690 44S1040 64 1200 40V70H0Z" className="fill-mun" />
          <path d="M0 60C280 72 500 50 760 60S1080 70 1200 56V70H0Z" className="fill-surface" />
        </svg>
      </header>

      <div className="wrap space-y-10 py-6">
        <section className="space-y-4">
          <h2 className="text-2xl font-bold">ผลล่าสุดที่มีของอุบลฯ</h2>
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-3">
            {overview.map(({ label, status, months, detail, note }) => (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd>
                  <span className="text-2xl"><StatusBadge status={status} /></span>
                  <p>{detail}</p>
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
            <div>
              <dt className="text-muted">ปลาและน้ำประปา</dt>
              <dd>
                <span className="text-2xl"><StatusBadge status="no-data" /></span>
                <p>ไม่ได้แปลว่าปลอดภัย</p>
              </dd>
            </div>
          </dl>
          <DrinkingNote />
          <Suspense>
            <Await promise={feed}>{(data) => <NewNotice items={data?.items ?? []} />}</Await>
          </Suspense>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold">แตะอำเภอเพื่อดูผล</h2>
          <div className="flex flex-wrap justify-between gap-2">
            <div className="flex gap-2">
              {ZONES.map((z) => (
                <Link
                  key={z}
                  to="/"
                  search={{ medium, zone: z }}
                  resetScroll={false}
                  data-on={z === zone}
                  className="pill"
                >
                  {ZONE_LABEL[z]}
                </Link>
              ))}
            </div>
            <div className="flex gap-2">
              {MEDIA.map((m) => (
                <Link
                  key={m}
                  to="/"
                  search={{ zone, medium: m, district: query.district }}
                  resetScroll={false}
                  data-on={m === medium}
                  className="pill"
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
                {zone === 'ubon' && (
                  <span className="flex flex-wrap gap-x-4 text-base text-ink">
                    <span><i className="mr-1.5 inline-block size-3 rounded-sm bg-within/60" />ไม่เกินเกณฑ์</span>
                    <span><i className="mr-1.5 inline-block size-3 rounded-sm bg-exceeds/60" />เกินเกณฑ์</span>
                    <span><i className="mr-1.5 inline-block size-3 rounded-sm bg-nodata/40" />ยังไม่มีข้อมูล</span>
                  </span>
                )}
                {medium === 'water' && (
                  <span className="flex items-center gap-1.5 text-base text-ink">
                    <StatusIcon status="exceeds" /> ตะกอนดินเกินมาตรฐาน
                  </span>
                )}
                ผลเป็นของจุดตรวจในพื้นที่นั้น ไม่ใช่น้ำทั้งพื้นที่
              </figcaption>
            </figure>
            {selected && selected.zone === zone ? (
              <aside className="card">
                <h3 className="text-2xl font-bold">{selected.name}</h3>
                <DistrictSummary district={selected} />
                <Link
                  to="/district/$districtId"
                  params={{ districtId: selected.id }}
                  className="pill w-full justify-center border-deep bg-deep font-semibold text-white"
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
    <aside className="card">
      <h3 className="pb-2 text-lg font-bold">มีผลตรวจ {known.length} จาก {districts.length} แห่ง</h3>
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
