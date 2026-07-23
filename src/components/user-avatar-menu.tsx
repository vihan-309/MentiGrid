'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { Mail, ShieldCheck, User, ExternalLink, Settings } from 'lucide-react'

export function UserAvatarMenu({
  email,
  name,
  avatarUrl,
  userId,
}: {
  email: string
  name: string
  avatarUrl?: string | null
  userId?: string
}) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const initial = (name?.charAt(0) || email?.charAt(0) || 'U').toUpperCase()

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div className="relative" ref={menuRef}>
      {/* Clickable User Avatar Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="h-9 w-9 rounded-full overflow-hidden flex items-center justify-center text-xs font-bold shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer focus:outline-none ring-2 ring-blue-500/30"
        title="View profile & details"
      >
        {avatarUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
        ) : (
          <div className="h-full w-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 flex items-center justify-center font-bold">
            {initial}
          </div>
        )}
      </button>

      {/* Popover Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-72 bg-white dark:bg-slate-900 rounded-2xl p-4 shadow-2xl border border-slate-200/80 dark:border-slate-800 z-50 animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="h-11 w-11 rounded-full overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
              {avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full bg-blue-600 text-white flex items-center justify-center font-extrabold text-sm">
                  {initial}
                </div>
              )}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {name}
              </span>
              <span className="text-xs text-blue-600 dark:text-blue-400 font-medium truncate flex items-center gap-1">
                <Mail className="h-3 w-3 shrink-0" />
                <span className="truncate">{email}</span>
              </span>
            </div>
          </div>

          <div className="pt-3 space-y-2">
            <div className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/50">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Status
              </span>
              <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                Signed In
              </span>
            </div>

            {userId && (
              <Link
                href={`/profile/${userId}`}
                onClick={() => setIsOpen(false)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <span className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-blue-500" />
                  View Public Profile
                </span>
                <ExternalLink className="h-3 w-3 text-slate-400" />
              </Link>
            )}

            <Link
              href="/dashboard/settings"
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Settings className="h-3.5 w-3.5 text-slate-500" />
              Edit Profile & Settings
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
