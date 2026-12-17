import { Link, useRouter } from '@tanstack/react-router'
import type { ErrorComponentProps } from '@tanstack/react-router'

export function DefaultCatchBoundary({ error }: ErrorComponentProps) {
  const router = useRouter()

  console.error('DefaultCatchBoundary Error:', error)

  return (
    <div className="wrap max-w-3xl space-y-4 py-10">
      <h1 className="text-4xl">เปิดหน้านี้ไม่ได้</h1>
      <p>ลองใหม่อีกครั้ง ถ้ายังไม่ได้ ให้กลับมาดูภายหลัง</p>
      {import.meta.env.DEV && <pre className="overflow-x-auto text-sm text-muted">{String(error)}</pre>}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <button type="button" onClick={() => router.invalidate()} className="btn">
          ลองใหม่
        </button>
        <Link to="/" className="link py-2">
          กลับหน้าแรก
        </Link>
      </div>
    </div>
  )
}
