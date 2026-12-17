import { Await, Link, createFileRoute, notFound, useRouter } from '@tanstack/react-router'
import { Suspense } from 'react'
import { DistrictSummary } from '~/components/DistrictSummary'
import { PageBand } from '~/components/River'
import { NotFound } from '~/components/NotFound'
import { StatusBadge } from '~/components/Status'
import { getUbonWells } from '~/water/groundwater'
import { districtStations, findDistrict, stationStatus } from '~/water/water'

export const Route = createFileRoute('/district/$districtId')({
  loader: ({ params }) => {
    const district = findDistrict(params.districtId)
    if (!district) throw notFound()
    const groundwater = district.zone === 'ubon'
        ? getUbonWells().catch(() => ({ kind: 'unavailable' as const }))
        : undefined
    return { district, groundwater, loadedAt: Date.now() }
  },
  staleTime: 60 * 60 * 1000,
  head: ({ loaderData }) => ({
    meta: [{ title: `${loaderData?.district.name ?? 'ไม่พบอำเภอ'} | น้ำใสบ่` }],
  }),
  component: DistrictPage,
  notFoundComponent: () => <NotFound>ไม่พบอำเภอนี้</NotFound>,
})

function DistrictPage() {
  const { district, groundwater, loadedAt } = Route.useLoaderData()
  const stations = districtStations(district)
  return (
    <article>
      <PageBand>
        <Link to="/" search={{ district: district.id }} className="inline-block py-2 underline underline-offset-4">
          กลับไปแผนที่
        </Link>
        <h1 className="text-4xl leading-tight sm:text-5xl sm:leading-tight">{district.name}</h1>
      </PageBand>
      <div className="wrap max-w-3xl space-y-10 py-5 sm:py-8">
        <DistrictSummary district={district} />

        {stations.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-2xl">ดูตัวเลขของแต่ละจุด</h2>
            <ul className="divide-y border-t-2 border-t-ink">
              {stations.map((station) => (
                <li key={station.id}>
                  <Link
                    to="/site/$siteId"
                    params={{ siteId: station.id }}
                    className="flex flex-wrap items-center justify-between gap-x-4 py-3 hover:underline"
                  >
                    <span>
                      <span className="block font-medium">{station.name}</span>
                      <span className="text-sm text-muted">
                        {station.river} · ล่าสุด {station.samples[0].period}
                        {station.samples[0].method && ` · ${station.samples[0].method}`}
                      </span>
                    </span>
                    <span className="text-sm">
                      น้ำ <StatusBadge status={stationStatus(station, 'water')} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {groundwater && (
          <section className="space-y-3">
            <h2 className="text-2xl">แมงกานีสและเหล็กในน้ำบาดาล</h2>
            <Suspense key={loadedAt} fallback={<p className="sheet">กำลังดึงข้อมูลน้ำบาดาล</p>}>
              <Await promise={groundwater}>
                {(data) => <Groundwater data={data} district={district.name} />}
              </Await>
            </Suspense>
          </section>
        )}

        <a
          href="https://epo12.pcd.go.th"
          target="_blank"
          rel="noreferrer"
          className="btn"
        >
          ขอข้อมูลจาก สคพ.12
        </a>
      </div>
    </article>
  )
}

function Groundwater({
  data,
  district,
}: {
  data: Awaited<ReturnType<typeof getUbonWells>>
  district: string
}) {
  const router = useRouter()
  const wells =
    data.kind === 'ok' ? data.wells.filter((w) => w.district === district) : []

  return (
    <>
      {data.kind === 'unavailable' ? (
        <p className="sheet">
          ดึงข้อมูลน้ำบาดาลไม่ได้ในตอนนี้{' '}
          <button type="button" onClick={() => router.invalidate()} className="link cursor-pointer py-1">
            ลองใหม่
          </button>
        </p>
      ) : wells.length === 0 ? (
        <p className="sheet">ไม่มีบ่อของอำเภอนี้ในชุดข้อมูล</p>
      ) : (
        <div className="sheet overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <thead className="text-sm text-muted">
              <tr>
                <th className="pr-4 pb-2 font-normal">บ่อ</th>
                <th className="pr-4 pb-2 font-normal">ตำบล</th>
                <th className="pr-4 pb-2 font-normal">แมงกานีส (มก./ล.)</th>
                <th className="pb-2 font-normal">เหล็ก (มก./ล.)</th>
              </tr>
            </thead>
            <tbody>
              {wells.map((well) => (
                <tr key={well.id}>
                  <td className="py-1 pr-4">{well.well}</td>
                  <td className="py-1 pr-4">{well.subdistrict}</td>
                  <td className="py-1 pr-4">{well.manganese.toFixed(1)}</td>
                  <td className="py-1">{well.iron.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-sm text-muted">
        ชุดข้อมูลไม่มีค่าสารหนู ไม่ระบุวันที่ตรวจ
        และเลือกมาเฉพาะบ่อราชการที่อยู่ในเกณฑ์บริโภค จึงใช้แทนบ่ออื่นไม่ได้{' '}
        <a href="https://data.go.th/dataset/elab" target="_blank" rel="noreferrer" className="link">
          กรมทรัพยากรน้ำบาดาล ผ่าน data.go.th
        </a>
      </p>
    </>
  )
}
