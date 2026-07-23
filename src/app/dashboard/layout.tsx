import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { SignOutButton } from '@/components/auth/sign-out-button'
import { ThemeToggle } from '@/components/theme-toggle'
import { DashboardNav } from '@/components/dashboard-nav'
import { DashboardHeaderSearch } from '@/components/dashboard-header-search'
import { DashboardAddDeckButton } from '@/components/dashboard-add-deck-button'
import { UserAvatarMenu } from '@/components/user-avatar-menu'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  // Retrieve user profile metadata or fallback
  const meta = user.user_metadata || {}
  const firstName = meta.first_name || meta.full_name?.split(' ')[0] || user.email?.split('@')[0] || 'User'
  const avatarUrl = meta.avatar_url || null

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f7] dark:bg-slate-950 text-slate-900 dark:text-white transition-colors">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200/60 dark:border-slate-800/60 bg-[#f5f5f7]/90 dark:bg-slate-950/90 backdrop-blur-xl">
        <div className="max-w-[1440px] mx-auto flex h-16 items-center justify-between px-3 sm:px-6 gap-2 sm:gap-4">
          {/* Left: Brand + Nav */}
          <div className="flex items-center gap-3 sm:gap-6">
            <Link href="/dashboard" className="font-black text-xl sm:text-2xl tracking-tighter text-[#0066ff] dark:text-blue-400 shrink-0">
              MentiGrid
            </Link>
            <DashboardNav />
          </div>

          {/* Center Working Search Input */}
          <div className="hidden lg:flex items-center flex-1 max-w-md">
            <Suspense fallback={<div className="h-9 w-full rounded-full bg-slate-200/60 dark:bg-slate-800/60 animate-pulse" />}>
              <DashboardHeaderSearch />
            </Suspense>
          </div>

          {/* Right: Actions (Add Deck + Theme + User) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <DashboardAddDeckButton />

            <ThemeToggle />

            {/* User Avatar with Email ID Popover */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 pl-1.5 sm:pl-2 border-l border-slate-200 dark:border-slate-800">
              <UserAvatarMenu
                email={user.email || ''}
                name={firstName}
                avatarUrl={avatarUrl}
                userId={user.id}
              />
              <SignOutButton />
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1440px] mx-auto w-full flex-1 px-3 sm:px-6 pt-4 sm:pt-6 pb-20">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/60 dark:border-slate-800/60 bg-white/60 dark:bg-slate-950/60">
        <div className="max-w-[1440px] mx-auto px-6 py-6 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
          <p>© {new Date().getFullYear()} MentiGrid Inc. All rights reserved.</p>
          <div className="flex items-center gap-6 font-medium">
            <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors">Privacy</a>
            <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors">Terms</a>
            <a href="#" className="hover:text-slate-700 dark:hover:text-slate-300 transition-colors">API Docs</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
