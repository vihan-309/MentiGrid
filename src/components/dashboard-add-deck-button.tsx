'use client'

import { useState } from 'react'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { Plus, Loader2 } from 'lucide-react'
import { createPresentation } from '@/app/dashboard/actions'
import { toast } from 'sonner'

export function DashboardAddDeckButton() {
  const [isCreating, setIsCreating] = useState(false)

  const handleCreate = async () => {
    setIsCreating(true)
    try {
      await createPresentation()
    } catch (e: unknown) {
      if (isRedirectError(e)) return
      const msg = e instanceof Error ? e.message : 'Failed to create presentation'
      toast.error(msg)
      setIsCreating(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleCreate}
      disabled={isCreating}
      className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 font-extrabold text-xs shadow-md hover:bg-black dark:hover:bg-slate-100 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 cursor-pointer"
    >
      {isCreating ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Plus className="h-4 w-4" />
      )}
      <span>Add presentation</span>
    </button>
  )
}
