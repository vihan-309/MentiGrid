import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import { Presentation as PresentationIcon, PlusCircle } from 'lucide-react'
import { createPresentation } from './actions'
import { PresentationList } from './presentation-list'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: presentations } = await supabase
    .from('presentations')
    .select('*, slides(*)')
    .eq('user_id', user?.id ?? '')
    .order('created_at', { ascending: false })

  const list = presentations ?? []

  return (
    <div className="flex flex-col gap-6 items-start text-left w-full">
      {/* Hero Section - Left-Aligned My Presentations Title */}
      <div className="pt-2 pb-2">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          My Presentations
        </h1>
      </div>

      {/* Main Presentation List */}
      <div className="w-full">
        {list.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 rounded-[2.5rem] bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl text-center max-w-xl mx-auto">
            <div className="h-16 w-16 rounded-2xl bg-blue-50 dark:bg-blue-950/50 flex items-center justify-center text-[#0047ab] dark:text-blue-400 mb-6">
              <PresentationIcon className="h-8 w-8" />
            </div>
            <h3 className="text-2xl font-bold mb-2 text-slate-900 dark:text-white">Start your first presentation</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">
              Create an interactive slide deck with real-time polling, Q&A, and word clouds.
            </p>
            <form action={createPresentation}>
              <Button type="submit" size="lg" className="bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 font-bold rounded-full px-8 h-12 shadow-lg">
                <PlusCircle className="mr-2 h-5 w-5" /> Add presentation
              </Button>
            </form>
          </div>
        ) : (
          <PresentationList initialPresentations={list} />
        )}
      </div>
    </div>
  )
}
