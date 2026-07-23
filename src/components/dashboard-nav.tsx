'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function DashboardNav() {
  const pathname = usePathname()
  const isDashboardActive = pathname === '/dashboard'
  const isSettingsActive = pathname?.startsWith('/dashboard/settings')

  return (
    <nav className="hidden md:flex items-center gap-2">
      <Link
        href="/dashboard"
        className={`px-4 py-2 text-xs font-bold transition-all rounded-full ${
          isDashboardActive
            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        Dashboard
      </Link>
      <Link
        href="/dashboard/settings"
        className={`px-4 py-2 text-xs font-bold transition-all rounded-full ${
          isSettingsActive
            ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
      >
        Settings
      </Link>
    </nav>
  )
}
