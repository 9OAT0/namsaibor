import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

export function NotFound({ children }: { children?: ReactNode }) {
  return (
    <div className="wrap space-y-3 py-10">
      <h1 className="text-3xl font-semibold">{children ?? 'ไม่พบหน้านี้'}</h1>
      <Link to="/" className="link inline-block py-2">
        กลับไปแผนที่
      </Link>
    </div>
  )
}
