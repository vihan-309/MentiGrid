'use client'

import { useState } from 'react'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { Search, X } from 'lucide-react'

export function DashboardHeaderSearch() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const query = searchParams.get('q') || ''

  const [prevQuery, setPrevQuery] = useState(query)
  const [value, setValue] = useState(query)

  if (query !== prevQuery) {
    setPrevQuery(query)
    setValue(query)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setValue(val)

    const params = new URLSearchParams(searchParams.toString())
    if (val.trim()) {
      params.set('q', val)
    } else {
      params.delete('q')
    }

    // Only update search query if on dashboard or navigate back to dashboard
    const targetPath = pathname.startsWith('/dashboard') ? pathname : '/dashboard'
    router.replace(`${targetPath}?${params.toString()}`, { scroll: false })
  }

  const handleClear = () => {
    setValue('')
    const params = new URLSearchParams(searchParams.toString())
    params.delete('q')
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="flex items-center max-w-md w-full relative">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={handleChange}
        placeholder="Search presentations..."
        className="w-full h-9 pl-9 pr-8 text-xs font-medium bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 rounded-full focus:outline-none focus:ring-2 focus:ring-slate-400/30 dark:focus:ring-slate-600/30 transition-all placeholder:text-slate-400 text-slate-800 dark:text-slate-200"
      />
      {value && (
        <button
          onClick={handleClear}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}
