'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { Button } from '@/components/ui/button'
import { Edit, Play, Trash2, Loader2, Download, RotateCcw, Archive, Plus } from 'lucide-react'
import { moveToTrash, restoreFromTrash, deletePresentationPermanently, createPresentation, moveAllToTrash, emptyTrash, deleteAllPresentations } from './actions'
import { downloadPresentationJSON } from '@/lib/export-presentation'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

type SlideItem = {
  question_text?: string
  type?: string
  options?: unknown
}

type Presentation = {
  id: string
  title: string
  access_code: string
  created_at: string
  is_active?: boolean
  slides?: SlideItem[]
}

const CARD_BG_ACCENTS = [
  'bg-gradient-to-b from-[#e8f4fc] to-[#d6ebf9] dark:from-slate-900 dark:to-slate-900/80',
  'bg-gradient-to-b from-[#f3f0ff] to-[#e7e0ff] dark:from-slate-900 dark:to-slate-900/80',
  'bg-gradient-to-b from-[#eefbf4] to-[#d7f5e5] dark:from-slate-900 dark:to-slate-900/80',
  'bg-gradient-to-b from-[#fff8ec] to-[#feeed0] dark:from-slate-900 dark:to-slate-900/80',
]

export function PresentationList({ initialPresentations }: { initialPresentations: Presentation[] }) {
  const [presentations, setPresentations] = useState<Presentation[]>(initialPresentations)
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'trash'>('all')
  const [, setSelectedCategory] = useState<string>('All Presentations')
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [openDialogId, setOpenDialogId] = useState<string | null>(null)

  const searchParams = useSearchParams()
  const searchQuery = searchParams.get('q') || ''

  // ⚡ Bolt: Memoize presentation lists to prevent O(n) filtering on unrelated state changes
  const activePresentations = useMemo(() => presentations.filter(p => p.is_active !== false), [presentations])
  const trashPresentations = useMemo(() => presentations.filter(p => p.is_active === false), [presentations])

  const handleCreateNew = async () => {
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

  const handleMoveToTrash = async (id: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setLoadingId(id)
    try {
      const result = await moveToTrash(id)
      if (result && 'error' in result) { toast.error(result.error as string); return }
      setPresentations(prev => prev.map(p => p.id === id ? { ...p, is_active: false } : p))
      toast.success('Moved to Trash!')
      setOpenDialogId(null)
    } catch { toast.error('Failed to trash') }
    finally { setLoadingId(null) }
  }

  const handleRestore = async (id: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setLoadingId(id)
    try {
      const result = await restoreFromTrash(id)
      if (result && 'error' in result) { toast.error(result.error as string); return }
      setPresentations(prev => prev.map(p => p.id === id ? { ...p, is_active: true } : p))
      toast.success('Restored successfully!')
    } catch { toast.error('Failed to restore') }
    finally { setLoadingId(null) }
  }

  const handlePermanentDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setLoadingId(id)
    try {
      const result = await deletePresentationPermanently(id)
      if (result && 'error' in result) { toast.error(result.error as string); return }
      setPresentations(prev => prev.filter(p => p.id !== id))
      toast.success('Permanently deleted')
      setOpenDialogId(null)
    } catch { toast.error('Failed to delete') }
    finally { setLoadingId(null) }
  }

  const handleDownload = (presentation: Presentation, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    downloadPresentationJSON(presentation, presentation.slides || [])
    toast.success(`Downloaded "${presentation.title}"`)
  }

  const handleMoveAllToTrash = async () => {
    setLoadingId('bulk-trash')
    try {
      const result = await moveAllToTrash()
      if (result && 'error' in result) { toast.error(result.error as string); return }
      setPresentations(prev => prev.map(p => ({ ...p, is_active: false })))
      toast.success('Moved all active presentations to Trash!')
      setOpenDialogId(null)
    } catch { toast.error('Failed to move presentations to Trash') }
    finally { setLoadingId(null) }
  }

  const handleEmptyTrash = async () => {
    setLoadingId('bulk-empty')
    try {
      const result = await emptyTrash()
      if (result && 'error' in result) { toast.error(result.error as string); return }
      setPresentations(prev => prev.filter(p => p.is_active !== false))
      toast.success('Emptied Trash Bin!')
      setOpenDialogId(null)
    } catch { toast.error('Failed to empty Trash') }
    finally { setLoadingId(null) }
  }

  const handleDeleteAllPermanently = async () => {
    setLoadingId('bulk-all-delete')
    try {
      const result = await deleteAllPresentations()
      if (result && 'error' in result) { toast.error(result.error as string); return }
      setPresentations([])
      toast.success('Deleted all presentations permanently!')
      setOpenDialogId(null)
    } catch { toast.error('Failed to delete all presentations') }
    finally { setLoadingId(null) }
  }

  // ⚡ Bolt: Memoize the search filter results to prevent expensive re-calculations on every render.
  // We also extract `searchQuery.toLowerCase()` outside the loop to save O(N + S) string allocations.
  const displayedList = useMemo(() => {
    const baseList = activeTab === 'trash' ? trashPresentations : activePresentations;
    const query = searchQuery.trim();

    if (!query) return baseList;

    const lowerQuery = query.toLowerCase();

    return baseList.filter(p =>
      p.title.toLowerCase().includes(lowerQuery) ||
      p.access_code.toLowerCase().includes(lowerQuery) ||
      (p.slides && p.slides.some((s: SlideItem) => s.question_text?.toLowerCase().includes(lowerQuery)))
    );
  }, [activeTab, trashPresentations, activePresentations, searchQuery]);

  return (
    <div className="space-y-6 pb-16 w-full">
      {/* Category Pills Bar - Left Aligned with Bulk Delete Button */}
      <div className="flex flex-wrap items-center justify-between gap-3 w-full">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => { setActiveTab('all'); setSelectedCategory('All Presentations') }}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
              activeTab !== 'trash'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100'
            }`}
          >
            All Presentations ({activePresentations.length})
          </button>

          <button
            onClick={() => { setActiveTab('trash'); setSelectedCategory('') }}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'trash'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-100'
            }`}
          >
            <Archive className="h-3.5 w-3.5" /> Trash ({trashPresentations.length})
          </button>
        </div>

        {/* Bulk Delete Actions */}
        <div>
          {activeTab !== 'trash' && activePresentations.length > 0 && (
            <AlertDialog open={openDialogId === 'bulk-delete-main'} onOpenChange={(open) => setOpenDialogId(open ? 'bulk-delete-main' : null)}>
              <AlertDialogTrigger
                className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400 border border-red-200/80 dark:border-red-900/40 hover:bg-red-100 dark:hover:bg-red-900/60 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {loadingId === 'bulk-trash' || loadingId === 'bulk-all-delete' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>Delete All</span>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete All Presentations?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Choose whether to move all {activePresentations.length} active presentations to Trash Bin or delete them permanently forever.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                  <AlertDialogCancel className="rounded-full mt-0">Cancel</AlertDialogCancel>
                  <Button variant="outline" onClick={handleMoveAllToTrash} className="rounded-full text-amber-600 border-amber-200 hover:bg-amber-50">
                    Move All to Trash
                  </Button>
                  <Button variant="destructive" onClick={handleDeleteAllPermanently} className="rounded-full">
                    Delete All Forever
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}

          {activeTab === 'trash' && trashPresentations.length > 0 && (
            <AlertDialog open={openDialogId === 'bulk-empty-trash'} onOpenChange={(open) => setOpenDialogId(open ? 'bulk-empty-trash' : null)}>
              <AlertDialogTrigger
                className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-red-600 text-white hover:bg-red-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                {loadingId === 'bulk-empty' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                <span>Empty Trash</span>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-3xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>Empty Trash Bin?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action will permanently delete all {trashPresentations.length} presentations in your Trash Bin. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                  <Button variant="destructive" onClick={handleEmptyTrash} className="rounded-full">
                    Empty Trash Permanently
                  </Button>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {searchQuery && (
        <div className="text-left text-xs font-semibold text-slate-500">
          Showing results for <span className="text-slate-900 dark:text-white font-bold">&quot;{searchQuery}&quot;</span> ({displayedList.length} found)
        </div>
      )}

      {/* Cards Grid - Auto-Fill minmax(300px, 1fr) Grid */}
      <div
        className="grid gap-6 w-full"
        style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}
      >
        {/* Render Presentation Cards */}
        {displayedList.map((presentation, idx) => {
          const bgAccent = CARD_BG_ACCENTS[idx % CARD_BG_ACCENTS.length]
          const slideCount = presentation.slides?.length || 0

          return (
            <div
              key={presentation.id}
              className="group relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-all duration-300 hover:shadow-xl hover:shadow-slate-300/30 dark:hover:shadow-slate-950/50 hover:-translate-y-1 flex flex-col justify-between"
            >
              {/* Graphic Banner */}
              <div className={`p-5 ${bgAccent} relative min-h-[160px] flex flex-col justify-between overflow-hidden border-b border-slate-100 dark:border-slate-800`}>
                <div className="my-auto flex flex-col items-center justify-center relative py-4">
                  <div className="w-full bg-white/90 dark:bg-slate-950/90 rounded-xl p-3 shadow-md border border-slate-200/60 dark:border-slate-800 transition-transform duration-500 group-hover:scale-105">
                    <div className="flex items-center justify-between mb-2 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                      <div className="flex gap-1">
                        <div className="w-2 h-2 rounded-full bg-red-400" />
                        <div className="w-2 h-2 rounded-full bg-yellow-400" />
                        <div className="w-2 h-2 rounded-full bg-green-400" />
                      </div>
                      <span className="text-[8px] font-mono font-bold text-slate-400 uppercase tracking-widest">{slideCount} Slides</span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full w-3/4 animate-pulse" />
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full w-1/2" />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 mt-3">
                      <div className="h-7 rounded-md bg-blue-100 dark:bg-blue-900/40 border border-blue-200/50" />
                      <div className="h-7 rounded-md bg-violet-100 dark:bg-violet-900/40 border border-violet-200/50" />
                      <div className="h-7 rounded-md bg-emerald-100 dark:bg-emerald-900/40 border border-emerald-200/50" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Footer Text & Actions */}
              <div className="p-5 flex flex-col gap-3">
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-1 group-hover:text-blue-600 transition-colors">
                    {presentation.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    Interactive presentation with real-time poll visualization, word cloud, and response tracking.
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {activeTab !== 'trash' ? (
                    <>
                      <Link
                        href={`/dashboard/presentation/${presentation.id}/edit`}
                        className="flex-1 h-10 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center gap-1.5 transition-all"
                      >
                        <Edit className="h-3.5 w-3.5" /> Edit Slide
                      </Link>
                      <Link
                        href={`/presentation/${presentation.id}/present`}
                        className="flex-1 h-10 rounded-full text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-100 flex items-center justify-center gap-1.5 transition-all shadow-md"
                      >
                        <Play className="h-3.5 w-3.5" /> Present
                      </Link>

                      <button
                        onClick={(e) => handleDownload(presentation, e)}
                        className="h-10 w-10 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                        title="Download JSON"
                      >
                        <Download className="h-4 w-4" />
                      </button>

                      <AlertDialog open={openDialogId === presentation.id} onOpenChange={(open) => setOpenDialogId(open ? presentation.id : null)}>
                        <AlertDialogTrigger
                          className="h-10 w-10 rounded-full flex items-center justify-center bg-slate-100 dark:bg-slate-800 text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                          title="Trash"
                        >
                          {loadingId === presentation.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-3xl">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Move to Trash?</AlertDialogTitle>
                            <AlertDialogDescription>
                              &quot;{presentation.title}&quot; will be moved to Trash Bin. You can restore it anytime.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                            <Button variant="destructive" onClick={(e) => handleMoveToTrash(presentation.id, e)} className="rounded-full">
                              Move to Trash
                            </Button>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={(e) => handleRestore(presentation.id, e)}
                        disabled={loadingId === presentation.id}
                        className="flex-1 h-10 rounded-full text-xs font-bold text-emerald-600 hover:bg-emerald-50 border-emerald-200"
                      >
                        <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Restore File
                      </Button>
                      <AlertDialog open={openDialogId === presentation.id} onOpenChange={(open) => setOpenDialogId(open ? presentation.id : null)}>
                        <AlertDialogTrigger className="h-10 w-10 rounded-full flex items-center justify-center bg-red-50 text-red-500 cursor-pointer">
                          <Trash2 className="h-4 w-4" />
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-3xl">
                          <AlertDialogHeader>
                            <AlertDialogTitle>Permanently Delete?</AlertDialogTitle>
                            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
                            <Button variant="destructive" onClick={(e) => handlePermanentDelete(presentation.id, e)} className="rounded-full">
                              Delete Forever
                            </Button>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </>
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {/* Start Blank Card */}
        <div
          onClick={handleCreateNew}
          className="group cursor-pointer rounded-[2rem] border-2 border-dashed border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 p-8 flex flex-col items-center justify-center text-center transition-all duration-300 hover:border-slate-900 dark:hover:border-white hover:bg-white dark:hover:bg-slate-900 min-h-[360px] hover:shadow-xl hover:-translate-y-1.5"
        >
          <div className="h-16 w-16 rounded-full bg-slate-100 dark:bg-slate-800 group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-900 transition-all duration-300 flex items-center justify-center text-slate-500 mb-6 shadow-sm group-hover:scale-110">
            {isCreating ? <Loader2 className="h-7 w-7 animate-spin" /> : <Plus className="h-7 w-7" />}
          </div>
          <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mb-2">
            Start Blank
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mb-6 leading-relaxed">
            Build your interactive presentation from scratch using our foundational grid components.
          </p>
          <Button
            type="button"
            variant="outline"
            disabled={isCreating}
            className="rounded-full px-6 text-xs font-bold border-slate-300 dark:border-slate-700 group-hover:bg-slate-900 group-hover:text-white dark:group-hover:bg-white dark:group-hover:text-slate-900 transition-all"
          >
            Add presentation
          </Button>
        </div>
      </div>
    </div>
  )
}
