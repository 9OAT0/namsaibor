import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

const RESOURCE_ID = 'e74578a3-d530-4282-8ab9-78647f9ffa80'
const CACHE_MS = 24 * 60 * 60 * 1000

const responseSchema = z.object({
  result: z.object({
    records: z.array(
      z
        .object({
          _id: z.number(),
          หมายเลขบ่อ: z.string(),
          ตำบล: z.string(),
          อำเภอ: z.string(),
          เหล็ก: z.coerce.number(),
          แมงกานีส: z.coerce.number(),
        })
        .transform((row) => ({
          id: row._id,
          well: row.หมายเลขบ่อ,
          subdistrict: row.ตำบล,
          district: row.อำเภอ,
          iron: row.เหล็ก,
          manganese: row.แมงกานีส,
        })),
    ),
  }),
})

type Well = z.infer<typeof responseSchema>['result']['records'][number]

let cache: { at: number; wells: Well[] } | undefined

export const getUbonWells = createServerFn({ method: 'GET' }).handler(
  async (): Promise<
    { kind: 'ok'; wells: Well[] } | { kind: 'unavailable' }
  > => {
    if (cache && Date.now() - cache.at < CACHE_MS) {
      return { kind: 'ok', wells: cache.wells }
    }
    const url = new URL('https://data.go.th/api/3/action/datastore_search')
    url.searchParams.set('resource_id', RESOURCE_ID)
    url.searchParams.set('limit', '600')
    url.searchParams.set('filters', JSON.stringify({ จังหวัด: 'อุบลราชธานี' }))
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
      if (!response.ok) return { kind: 'unavailable' }
      const { result } = responseSchema.parse(await response.json())
      cache = { at: Date.now(), wells: result.records }
      return { kind: 'ok', wells: result.records }
    } catch {
      return { kind: 'unavailable' }
    }
  },
)
