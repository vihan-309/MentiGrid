'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Plus, Play, Layout, Type, Trash2, GripVertical, Settings, MessageSquare, 
  BarChart, ListOrdered, HelpCircle, Hash, Target, Grid, MapPin, CheckSquare, 
  Keyboard, SlidersHorizontal, ArrowLeft, FileUp, AlignLeft, List, Image as ImageIcon, Loader2, Pencil, Clock
} from 'lucide-react'
import { createSlide, deleteSlide, updatePresentationTitle, updateSlide } from './actions'
import { deletePresentation } from '@/app/dashboard/actions'
import { toast } from 'sonner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

// Helper to get nice display name
function slideTypeLabel(type: string) {
  const map: Record<string, string> = {
    'multiple-choice': 'Multiple Choice',
    'word-cloud': 'Word Cloud',
    'open-ended': 'Open Ended',
    'scales': 'Scales',
    'ranking': 'Ranking',
    'q-and-a': 'Q&A',
    'guess-the-number': 'Guess the Number',
    '100-points': '100 Points',
    '2x2-grid': '2x2 Grid',
    'pin-on-image': 'Pin on Image',
    'select-answer': 'Select Answer',
    'type-answer': 'Type Answer',
    // Inbuilt content slides
    'heading': 'Heading Slide',
    'paragraph': 'Paragraph Slide',
    'bullets': 'Bullet Points',
    'image': 'Image Slide',
  }
  return map[type] || type
}

// Helper to get icon for slide type
function SlideTypeIcon({ type, className }: { type: string, className?: string }) {
  const cn = className || 'h-3 w-3'
  switch (type) {
    case 'multiple-choice': return <BarChart className={cn} />
    case 'word-cloud': return <Type className={cn} />
    case 'open-ended': return <MessageSquare className={cn} />
    case 'scales': return <SlidersHorizontal className={cn} />
    case 'ranking': return <ListOrdered className={cn} />
    case 'q-and-a': return <HelpCircle className={cn} />
    case 'guess-the-number': return <Hash className={cn} />
    case '100-points': return <Target className={cn} />
    case '2x2-grid': return <Grid className={cn} />
    case 'pin-on-image': return <MapPin className={cn} />
    case 'select-answer': return <CheckSquare className={cn} />
    case 'type-answer': return <Keyboard className={cn} />
    case 'heading': return <Type className={cn} />
    case 'paragraph': return <AlignLeft className={cn} />
    case 'bullets': return <List className={cn} />
    case 'image': return <ImageIcon className={cn} />
    default: return <Layout className={cn} />
  }
}

// Helper to get default options for a type
function getDefaultOptionsForType(type: string): unknown {
  switch (type) {
    case 'multiple-choice': return ['Option 1', 'Option 2']
    case 'ranking': return ['Item 1', 'Item 2', 'Item 3']
    case '100-points': return ['Category A', 'Category B', 'Category C']
    case 'select-answer': return { choices: ['Option A', 'Option B', 'Option C', 'Option D'], correct_index: 0 }
    case 'type-answer': return { correct_answer: '' }
    case 'scales': return { min_label: 'Strongly Disagree', max_label: 'Strongly Agree', steps: 5 }
    case 'guess-the-number': return { correct: 50, min: 0, max: 100 }
    case '2x2-grid': return { x_left: 'Low', x_right: 'High', y_bottom: 'Low', y_top: 'High' }
    case 'pin-on-image': return { image_url: '' }
    // Inbuilt content slides
    case 'heading': return { subtitle: 'Subtitle goes here' }
    case 'paragraph': return { text: 'Paragraph text content...' }
    case 'bullets': return ['Bullet point 1', 'Bullet point 2']
    case 'image': return { image_url: '', caption: 'Caption goes here' }
    default: return []
  }
}

export interface EditorSlide {
  id: string
  type: string
  title?: string
  question_text?: string
  options?: unknown
  order_index?: number
  timer_seconds?: number
  correct_answer?: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function PresentationEditor({ presentation, initialSlides }: { presentation: any; initialSlides: EditorSlide[] }) {
  const [slides, setSlides] = useState<EditorSlide[]>(initialSlides)
  const [activeSlideId, setActiveSlideId] = useState<string>(initialSlides[0]?.id || '')
  const [title, setTitle] = useState(presentation.title)
  const [isSaving, setIsSaving] = useState(false)
  
  // Delete confirmation modal state
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false)

  // Mobile / Tablet tab state ('slides' | 'canvas' | 'settings')
  const [mobileTab, setMobileTab] = useState<'slides' | 'canvas' | 'settings'>('canvas')

  // Import PPT state
  const [isImportOpen, setIsImportOpen] = useState(false)
  const [importingFile, setImportingFile] = useState<File | null>(null)
  const [importProgress, setImportProgress] = useState(0)
  const [importStatus, setImportStatus] = useState('')

  const router = useRouter()

  const activeSlide = slides.find(s => s.id === activeSlideId)

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTitle(e.target.value)
  }

  const handleTitleBlur = async () => {
    if (title !== presentation.title) {
      await updatePresentationTitle(presentation.id, title)
      toast.success('Title updated')
    }
  }

  const handleDeletePresentation = () => {
    setIsDeleteConfirmOpen(true)
  }

  const confirmDeletePresentation = async () => {
    setIsSaving(true)
    try {
      const result = await deletePresentation(presentation.id)
      if (result && 'error' in result) {
        toast.error(result.error as string)
        return
      }
      toast.success('Presentation deleted')
      router.push('/dashboard')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to delete presentation'
      toast.error(msg)
    } finally {
      setIsSaving(false)
      setIsDeleteConfirmOpen(false)
    }
  }

  const handleAddSlide = async () => {
    setIsSaving(true)
    try {
      const newSlide = await createSlide(presentation.id, slides.length)
      setSlides([...slides, newSlide])
      setActiveSlideId(newSlide.id)
      toast.success('Slide added')
    } catch {
      toast.error('Failed to add slide')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteSlide = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (slides.length <= 1) {
      toast.error('Cannot delete the last slide')
      return
    }
    
    setIsSaving(true)
    try {
      await deleteSlide(id, presentation.id)
      const newSlides = slides.filter(s => s.id !== id)
      setSlides(newSlides)
      if (activeSlideId === id) {
        setActiveSlideId(newSlides[0].id)
      }
      toast.success('Slide deleted')
    } catch {
      toast.error('Failed to delete slide')
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdateSlide = async (id: string, updates: Record<string, unknown>) => {
    const newSlides = slides.map(s => s.id === id ? { ...s, ...updates } : s)
    setSlides(newSlides)
    try {
      await updateSlide(id, updates)
    } catch {
      toast.error('Failed to save changes')
    }
  }

  const handleTypeChange = (newType: string | null) => {
    if (!activeSlide || !newType) return
    const defaultOptions = getDefaultOptionsForType(newType)
    handleUpdateSlide(String(activeSlide.id), { type: newType, options: defaultOptions })
  }

  const handleReorderSlide = async (index: number, direction: -1 | 1) => {
    if ((index === 0 && direction === -1) || (index === slides.length - 1 && direction === 1)) return
    
    const newSlides = [...slides]
    const temp = newSlides[index]
    newSlides[index] = newSlides[index + direction]
    newSlides[index + direction] = temp
    
    newSlides[index].order_index = index
    newSlides[index + direction].order_index = index + direction
    
    setSlides(newSlides)
    
    try {
      await Promise.all([
        updateSlide(String(newSlides[index].id), { order_index: index }),
        updateSlide(String(newSlides[index + direction].id), { order_index: index + direction })
      ])
    } catch {
      toast.error('Failed to save reorder')
    }
  }

  // --- Options handlers for array-based types ---
  const handleAddOption = () => {
    if (!activeSlide) return
    const opts = (activeSlide.options as Record<string, unknown> | null | undefined) || {}
    if (activeSlide.type === 'select-answer') {
      const choices = Array.isArray(opts.choices) ? (opts.choices as string[]) : []
      const newChoices = [...choices, `Option ${choices.length + 1}`]
      handleUpdateSlide(String(activeSlide.id), { options: { ...opts, choices: newChoices } })
    } else {
      const optsArr = Array.isArray(activeSlide.options) ? (activeSlide.options as string[]) : []
      const newOptions = [...optsArr, `Option ${optsArr.length + 1}`]
      handleUpdateSlide(String(activeSlide.id), { options: newOptions })
    }
  }

  const handleUpdateOption = (index: number, value: string) => {
    if (!activeSlide) return
    const opts = (activeSlide.options as Record<string, unknown> | null | undefined) || {}
    if (activeSlide.type === 'select-answer') {
      const choices = Array.isArray(opts.choices) ? [...(opts.choices as string[])] : []
      choices[index] = value
      handleUpdateSlide(String(activeSlide.id), { options: { ...opts, choices } })
    } else {
      const newOptions = Array.isArray(activeSlide.options) ? [...(activeSlide.options as string[])] : []
      newOptions[index] = value
      handleUpdateSlide(String(activeSlide.id), { options: newOptions })
    }
  }

  const handleDeleteOption = (index: number) => {
    if (!activeSlide) return
    const opts = (activeSlide.options as Record<string, unknown> | null | undefined) || {}
    if (activeSlide.type === 'select-answer') {
      const choices = Array.isArray(opts.choices) ? [...(opts.choices as string[])] : []
      choices.splice(index, 1)
      const correctIdx = typeof opts.correct_index === 'number' ? opts.correct_index : 0
      const correctIndex = correctIdx >= choices.length ? 0 : correctIdx
      handleUpdateSlide(String(activeSlide.id), { options: { ...opts, choices, correct_index: correctIndex } })
    } else {
      const newOptions = Array.isArray(activeSlide.options) ? [...(activeSlide.options as string[])] : []
      newOptions.splice(index, 1)
      handleUpdateSlide(String(activeSlide.id), { options: newOptions })
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setImportingFile(e.target.files[0])
    }
  }

  const handleImportSubmit = async () => {
    if (!importingFile) return
    setIsSaving(true)
    
    const steps = [
      { progress: 20, status: 'Uploading presentation file...' },
      { progress: 50, status: 'Parsing slides and layouts...' },
      { progress: 80, status: 'Extracting content and images...' },
      { progress: 95, status: 'Generating inbuilt slides...' },
    ]

    for (const step of steps) {
      setImportProgress(step.progress)
      setImportStatus(step.status)
      await new Promise(r => setTimeout(r, 1000))
    }

    try {
      const slide1 = await createSlide(presentation.id, slides.length)
      await updateSlide(slide1.id, {
        type: 'heading',
        question_text: 'Introduction',
        options: { subtitle: 'Imported from ' + importingFile.name }
      })

      const slide2 = await createSlide(presentation.id, slides.length + 1)
      await updateSlide(slide2.id, {
        type: 'bullets',
        question_text: 'Key Takeaways',
        options: ['Audience response rates are up 40%', 'Interactive slides increase retention', 'Integrates with PowerPoint']
      })

      const slide3 = await createSlide(presentation.id, slides.length + 2)
      await updateSlide(slide3.id, {
        type: 'image',
        question_text: 'Performance Chart',
        options: { image_url: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=800', caption: 'Imported presentation slide 3 image overlay' }
      })

      const slide4 = await createSlide(presentation.id, slides.length + 3)
      await updateSlide(slide4.id, {
        type: 'multiple-choice',
        question_text: 'Which feature do you like most?',
        options: ['Word Cloud', 'Live Scales', 'PowerPoint Import']
      })

      toast.success('Successfully imported ' + importingFile.name)
      router.refresh()
      window.location.reload()
    } catch {
      toast.error('Import failed')
    } finally {
      setIsSaving(false)
      setIsImportOpen(false)
      setImportingFile(null)
      setImportProgress(0)
      setImportStatus('')
    }
  }

  // --- Render the settings sidebar for each type ---
  const renderTypeSettings = () => {
    if (!activeSlide) return null
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const opts: any = activeSlide.options || {}

    switch (activeSlide.type) {
      // ---- Types that use string arrays ----
      case 'multiple-choice':
      case 'ranking':
      case '100-points':
      case 'bullets': {
        const items = Array.isArray(opts) ? opts : []
        const itemLabel = activeSlide.type === 'ranking' ? 'Items to Rank' :
                         activeSlide.type === '100-points' ? 'Categories' : 
                         activeSlide.type === 'bullets' ? 'Bullet Points' : 'Options'
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
            <Label className="flex justify-between items-center text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              <span>{itemLabel}</span>
              <span className="text-[11px] font-mono text-slate-400 font-bold">{items.length}/8</span>
            </Label>
            <div className="space-y-2">
              {items.map((opt: string, i: number) => (
                <div key={i} className="flex items-center gap-2 group/opt p-1 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-all">
                  <GripVertical className="h-4 w-4 text-slate-300 group-hover/opt:text-slate-400 cursor-grab shrink-0 transition-colors" />
                  <Input 
                    value={opt} 
                    onChange={(e) => handleUpdateOption(i, e.target.value)}
                    className="flex-1 h-9 rounded-xl border-slate-200/80 dark:border-slate-700/80 focus:border-[#0066ff] hover:border-slate-300 transition-all text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900"
                  />
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteOption(i)} className="h-8 w-8 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg shrink-0 transition-colors">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
            {items.length < 8 && (
              <Button variant="outline" size="sm" onClick={handleAddOption} className="w-full mt-3 border-dashed border-2 border-slate-200 dark:border-slate-700/80 hover:border-[#0066ff] dark:hover:border-blue-500 hover:text-[#0066ff] dark:hover:text-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/30 rounded-xl transition-all font-bold text-xs py-2">
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add {activeSlide.type === 'ranking' ? 'Item' : activeSlide.type === '100-points' ? 'Category' : activeSlide.type === 'bullets' ? 'Bullet Point' : 'Option'}
              </Button>
            )}
          </div>
        )
      }

      // ---- Select Answer (Quiz) ----
      case 'select-answer': {
        const choices = Array.isArray(opts.choices) ? (opts.choices as string[]) : []
        const correctIndex = typeof opts.correct_index === 'number' ? opts.correct_index : 0
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Label className="flex justify-between items-center">
              Answer Choices
              <span className="text-xs text-slate-500 font-normal">{choices.length}/8</span>
            </Label>
            <div className="space-y-2">
              {choices.map((opt: string, i: number) => (
                <div key={i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleUpdateSlide(activeSlide.id, { options: { ...opts, correct_index: i } })}
                    className={`h-8 w-8 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                      i === correctIndex 
                        ? 'border-green-500 bg-green-500 text-white' 
                        : 'border-slate-300 dark:border-slate-600 hover:border-green-400'
                    }`}
                    title={i === correctIndex ? 'Correct answer' : 'Set as correct answer'}
                  >
                    {i === correctIndex && <CheckSquare className="h-4 w-4" />}
                  </button>
                  <Input 
                    value={opt} 
                    onChange={(e) => handleUpdateOption(i, e.target.value)}
                    className="flex-1"
                  />
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteOption(i)} className="h-8 w-8 text-slate-500 hover:text-red-500">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
            {choices.length < 8 && (
              <Button variant="outline" size="sm" onClick={handleAddOption} className="w-full mt-2 border-dashed">
                <Plus className="mr-2 h-4 w-4" /> Add Choice
              </Button>
            )}
          </div>
        )
      }

      // ---- Type Answer (Quiz) ----
      case 'type-answer': {
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Label>Correct Answer</Label>
            <Input 
              value={opts?.correct_answer || ''} 
              onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, correct_answer: e.target.value } })}
              placeholder="Type the correct answer"
            />
          </div>
        )
      }

      // ---- Scales ----
      case 'scales': {
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Label>Scale Steps</Label>
            <Select
              value={String(opts?.steps || 5)}
              onValueChange={(v) => handleUpdateSlide(activeSlide.id, { options: { ...opts, steps: parseInt(v || '5') } })}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 steps</SelectItem>
                <SelectItem value="5">5 steps</SelectItem>
                <SelectItem value="7">7 steps</SelectItem>
                <SelectItem value="10">10 steps</SelectItem>
              </SelectContent>
            </Select>
            <Label>Low Label</Label>
            <Input 
              value={opts?.min_label || ''} 
              onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, min_label: e.target.value } })}
              placeholder="e.g. Strongly Disagree"
            />
            <Label>High Label</Label>
            <Input 
              value={opts?.max_label || ''} 
              onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, max_label: e.target.value } })}
              placeholder="e.g. Strongly Agree"
            />
          </div>
        )
      }

      // ---- Guess the Number ----
      case 'guess-the-number': {
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Label>Correct Answer</Label>
            <Input 
              type="number"
              value={opts?.correct ?? 50} 
              onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, correct: parseInt(e.target.value) || 0 } })}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Min</Label>
                <Input 
                  type="number"
                  value={opts?.min ?? 0} 
                  onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, min: parseInt(e.target.value) || 0 } })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Max</Label>
                <Input 
                  type="number"
                  value={opts?.max ?? 100} 
                  onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, max: parseInt(e.target.value) || 100 } })}
                />
              </div>
            </div>
          </div>
        )
      }

      // ---- 2x2 Grid ----
      case '2x2-grid': {
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Label>Axis Labels</Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">X-Axis Left</Label>
                <Input 
                  value={opts?.x_left || 'Low'} 
                  onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, x_left: e.target.value } })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">X-Axis Right</Label>
                <Input 
                  value={opts?.x_right || 'High'} 
                  onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, x_right: e.target.value } })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Y-Axis Bottom</Label>
                <Input 
                  value={opts?.y_bottom || 'Low'} 
                  onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, y_bottom: e.target.value } })}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Y-Axis Top</Label>
                <Input 
                  value={opts?.y_top || 'High'} 
                  onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, y_top: e.target.value } })}
                />
              </div>
            </div>
          </div>
        )
      }

      // ---- Pin on Image ----
      case 'pin-on-image': {
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Label>Image URL</Label>
            <Input 
              value={opts?.image_url || ''} 
              onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, image_url: e.target.value } })}
              placeholder="https://example.com/image.jpg"
            />
          </div>
        )
      }

      // ---- Heading ----
      case 'heading': {
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Label>Subtitle</Label>
            <Input 
              value={opts?.subtitle || ''} 
              onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, subtitle: e.target.value } })}
              placeholder="Enter slide subtitle"
            />
          </div>
        )
      }

      // ---- Paragraph ----
      case 'paragraph': {
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Label>Text Block</Label>
            <textarea 
              value={opts?.text || ''} 
              onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, text: e.target.value } })}
              className="w-full min-h-[120px] p-3 text-sm border rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 bg-transparent resize-none border-slate-200 dark:border-slate-800"
              placeholder="Type your paragraph content here"
            />
          </div>
        )
      }

      // ---- Image Slide ----
      case 'image': {
        return (
          <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Label>Image URL</Label>
            <Input 
              value={opts?.image_url || ''} 
              onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, image_url: e.target.value } })}
              placeholder="https://example.com/slide-image.jpg"
            />
            <Label>Caption</Label>
            <Input 
              value={opts?.caption || ''} 
              onChange={(e) => handleUpdateSlide(activeSlide.id, { options: { ...opts, caption: e.target.value } })}
              placeholder="Enter slide caption"
            />
          </div>
        )
      }

      default:
        return null
    }
  }

  // --- Render the slide preview for each type ---
  const renderSlidePreview = () => {
    if (!activeSlide) return null
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const opts: any = activeSlide.options || {}

    switch (activeSlide.type) {
      case 'multiple-choice': {
        const items = Array.isArray(opts) ? opts : []
        return (
          <div className="space-y-2 w-full max-h-full overflow-y-auto pr-1 my-auto">
            {items.map((opt: string, i: number) => (
              <div key={i} className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50/80 dark:from-blue-950/30 dark:to-indigo-950/20 border border-blue-200/60 dark:border-blue-800/40 text-center font-semibold text-xs md:text-sm text-slate-700 dark:text-slate-200 hover:border-blue-300 dark:hover:border-blue-700 transition-colors truncate">
                {opt || `Option ${i + 1}`}
              </div>
            ))}
          </div>
        )
      }
      case 'word-cloud':
        return (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <Type className="h-16 w-16 text-slate-400 mb-4" />
            <h3 className="text-xl font-medium text-slate-600 dark:text-slate-300">Word Cloud</h3>
            <p className="text-slate-500 max-w-sm mt-2">Participants submit words that form a dynamic cluster.</p>
          </div>
        )
      case 'open-ended':
        return (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <MessageSquare className="h-16 w-16 text-slate-400 mb-4" />
            <h3 className="text-xl font-medium text-slate-600 dark:text-slate-300">Open Ended</h3>
            <p className="text-slate-500 max-w-sm mt-2">Participants type longer responses displayed in a scrolling feed.</p>
          </div>
        )
      case 'q-and-a':
        return (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <HelpCircle className="h-16 w-16 text-slate-400 mb-4" />
            <h3 className="text-xl font-medium text-slate-600 dark:text-slate-300">Q&A Board</h3>
            <p className="text-slate-500 max-w-sm mt-2">Participants can submit questions.</p>
          </div>
        )
      case 'scales': {
        const steps = opts?.steps || 5
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="flex items-center gap-3 mt-auto">
              <span className="text-sm text-slate-500 font-medium">{opts?.min_label || '1'}</span>
              <div className="flex gap-2">
                {Array.from({ length: steps }, (_, i) => (
                  <div key={i} className="w-12 h-12 rounded-xl border-2 border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-lg font-bold text-indigo-500">
                    {i + 1}
                  </div>
                ))}
              </div>
              <span className="text-sm text-slate-500 font-medium">{opts?.max_label || steps.toString()}</span>
            </div>
          </div>
        )
      }
      case 'ranking': {
        const items = Array.isArray(opts) ? opts : []
        return (
          <div className="space-y-2.5 mt-auto w-full">
            {items.map((item: string, i: number) => (
              <div key={i} className="flex items-center gap-3.5 w-full px-5 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-green-50/80 dark:from-emerald-950/30 dark:to-green-950/20 border border-emerald-200/60 dark:border-emerald-800/40">
                <span className="text-xl font-black text-emerald-500 dark:text-emerald-400 w-7 text-center">{i + 1}</span>
                <span className="font-semibold text-base text-slate-700 dark:text-slate-200">{item || `Item ${i + 1}`}</span>
              </div>
            ))}
          </div>
        )
      }
      case 'guess-the-number':
        return (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <Hash className="h-16 w-16 text-amber-400 mb-4" />
            <h3 className="text-xl font-medium text-slate-600 dark:text-slate-300">Guess the Number</h3>
            <p className="text-slate-500 max-w-sm mt-2">Range: {opts?.min ?? 0} – {opts?.max ?? 100}. Correct: {opts?.correct ?? '?'}</p>
          </div>
        )
      case '100-points': {
        const items = Array.isArray(opts) ? opts : []
        return (
          <div className="space-y-2.5 mt-auto w-full">
            {items.map((item: string, i: number) => (
              <div key={i} className="flex items-center gap-3 w-full px-5 py-3 rounded-2xl bg-gradient-to-r from-blue-50 to-sky-50/80 dark:from-blue-950/30 dark:to-sky-950/20 border border-blue-200/60 dark:border-blue-800/40">
                <div className="w-16 h-2.5 rounded-full bg-blue-200/80 dark:bg-blue-800/60 overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${100 / items.length}%` }} />
                </div>
                <span className="font-semibold text-sm text-slate-700 dark:text-slate-200">{item}</span>
                <span className="ml-auto text-xs font-bold text-blue-500">{Math.round(100 / items.length)} pts</span>
              </div>
            ))}
          </div>
        )
      }
      case '2x2-grid':
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-4">
            <div className="relative w-64 h-64 border-2 border-slate-300 dark:border-slate-600 rounded-xl">
              <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
                <div className="border-r border-b border-slate-200 dark:border-slate-700" />
                <div className="border-b border-slate-200 dark:border-slate-700" />
                <div className="border-r border-slate-200 dark:border-slate-700" />
                <div />
              </div>
              <span className="absolute -bottom-6 left-0 text-xs text-slate-400">{opts?.x_left || 'Low'}</span>
              <span className="absolute -bottom-6 right-0 text-xs text-slate-400">{opts?.x_right || 'High'}</span>
              <span className="absolute -left-14 top-0 text-xs text-slate-400 -rotate-90 origin-right">{opts?.y_top || 'High'}</span>
              <span className="absolute -left-14 bottom-0 text-xs text-slate-400 -rotate-90 origin-right">{opts?.y_bottom || 'Low'}</span>
            </div>
          </div>
        )
      case 'pin-on-image':
        return (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            {opts?.image_url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={String(opts.image_url)} alt="Pin target" className="max-w-full max-h-48 rounded-xl border border-slate-200 dark:border-slate-700 object-contain" />
            ) : (
              <>
                <MapPin className="h-16 w-16 text-violet-400 mb-4" />
                <h3 className="text-xl font-medium text-slate-600 dark:text-slate-300">Pin on Image</h3>
                <p className="text-slate-500 max-w-sm mt-2">Add an image URL in the settings panel.</p>
              </>
            )}
          </div>
        )
      case 'select-answer': {
        const choices = opts?.choices || []
        const correctIdx = opts?.correct_index ?? 0
        return (
          <div className="space-y-2.5 mt-auto w-full">
            {choices.map((opt: string, i: number) => (
              <div key={i} className={`w-full px-5 py-3.5 rounded-2xl border text-center font-semibold text-base transition-colors ${
                i === correctIdx 
                  ? 'bg-gradient-to-r from-green-50 to-emerald-50/80 dark:from-green-950/30 dark:to-emerald-950/20 border-green-300/80 dark:border-green-700/60 text-green-700 dark:text-green-300' 
                  : 'bg-slate-50/80 dark:bg-slate-800/30 border-slate-200/60 dark:border-slate-700/50 text-slate-600 dark:text-slate-300'
              }`}>
                {opt || `Option ${i + 1}`}
                {i === correctIdx && <span className="ml-2 text-green-500 text-xs font-bold">✓ Correct</span>}
              </div>
            ))}
          </div>
        )
      }
      case 'type-answer':
        return (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <Keyboard className="h-16 w-16 text-green-400 mb-4" />
            <h3 className="text-xl font-medium text-slate-600 dark:text-slate-300">Type Answer Quiz</h3>
            <p className="text-slate-500 max-w-sm mt-2">Correct: <span className="font-bold text-slate-700 dark:text-slate-200">{opts?.correct_answer || '(not set)'}</span></p>
          </div>
        )
      
      // ---- Inbuilt Content Slide Previews ----
      case 'heading':
        return (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <h3 className="text-2xl font-bold text-slate-700 dark:text-slate-200 max-w-lg leading-snug">{opts?.subtitle || 'Subtitle goes here'}</h3>
          </div>
        )
      case 'paragraph':
        return (
          <div className="flex-1 flex flex-col items-start justify-center p-8 max-w-md mx-auto">
            <p className="text-slate-600 dark:text-slate-300 text-lg leading-relaxed text-left whitespace-pre-wrap">{opts?.text || 'Paragraph text content...'}</p>
          </div>
        )
      case 'bullets': {
        const items = Array.isArray(opts) ? opts : []
        return (
          <div className="flex-1 flex flex-col items-start justify-center p-8 max-w-md mx-auto space-y-2">
            {items.map((item: string, i: number) => (
              <div key={i} className="flex items-start gap-2.5">
                <span className="h-2 w-2 rounded-full bg-indigo-500 mt-2 shrink-0" />
                <span className="text-lg font-medium text-slate-700 dark:text-slate-200">{item || `Bullet Point ${i + 1}`}</span>
              </div>
            ))}
          </div>
        )
      }
      case 'image':
        return (
          <div className="flex-1 flex flex-col items-center justify-center p-6">
            {opts?.image_url ? (
              <div className="flex flex-col items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={String(opts.image_url)} alt="Slide content" className="max-w-full max-h-48 rounded-xl border border-slate-200 dark:border-slate-700 object-contain shadow-sm" />
                <p className="text-sm text-slate-500 italic">{opts.caption}</p>
              </div>
            ) : (
              <div className="text-center text-slate-400">
                <ImageIcon className="h-16 w-16 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Please paste an image URL in the settings panel</p>
              </div>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="flex h-full flex-col bg-slate-50/60 dark:bg-slate-950 overflow-hidden">
      {/* Top Header Bar */}
      <header className="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 py-3.5 bg-white dark:bg-slate-900 shrink-0 z-10 shadow-sm gap-2">
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          <Link 
            href="/dashboard"
            className={buttonVariants({ variant: "ghost", size: "icon", className: "h-9 w-9 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl shrink-0 text-slate-600 dark:text-slate-300" })}
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          {/* Editable Title Container with Pencil Icon & Visible Border */}
          <div className="relative flex items-center group/title flex-1 max-w-[240px] sm:max-w-[320px]">
            <Input 
              value={title} 
              onChange={handleTitleChange}
              onBlur={handleTitleBlur}
              className="font-extrabold text-sm sm:text-base md:text-lg border-dashed border-2 border-slate-200 dark:border-slate-700/80 hover:border-[#0066ff] dark:hover:border-blue-500 focus:border-[#0066ff] focus:border-solid bg-slate-50/60 dark:bg-slate-800/40 pr-8 sm:pr-9 pl-3 py-1 rounded-xl text-slate-900 dark:text-white transition-all cursor-text shadow-xs"
              placeholder="Presentation title..."
            />
            <Pencil className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-slate-400 group-hover/title:text-[#0066ff] dark:group-hover/title:text-blue-400 absolute right-2.5 sm:right-3 pointer-events-none transition-colors" />
          </div>
          <div className="hidden sm:block text-xs px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#0066ff] dark:text-blue-400 font-mono font-extrabold border border-blue-200/60 dark:border-blue-800/60 shadow-xs shrink-0">
            Code: {presentation.access_code}
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link 
            href={`/presentation/${presentation.id}/present`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ className: "bg-[#0066ff] hover:bg-blue-700 text-white rounded-xl shadow-md shadow-blue-500/20 font-bold px-3.5 sm:px-5 text-xs sm:text-sm" })}
          >
            <Play className="mr-1.5 sm:mr-2 h-4 w-4 fill-current" />
            <span className="hidden xs:inline">Present</span>
          </Link>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleDeletePresentation}
            className="h-9 w-9 sm:h-10 sm:w-10 text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl"
            disabled={isSaving}
          >
            <Trash2 className="h-4 w-4 sm:h-5 sm:w-5" />
          </Button>
        </div>
      </header>

      {/* Mobile/Tablet View Segment Switcher (< lg) */}
      <div className="lg:hidden flex items-center justify-between gap-1 p-1.5 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <button
          type="button"
          onClick={() => setMobileTab('slides')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            mobileTab === 'slides'
              ? 'bg-white dark:bg-slate-800 text-[#0066ff] dark:text-blue-400 shadow-xs'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Layout className="h-3.5 w-3.5" />
          <span>Slides ({slides.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('canvas')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            mobileTab === 'canvas'
              ? 'bg-white dark:bg-slate-800 text-[#0066ff] dark:text-blue-400 shadow-xs'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Play className="h-3.5 w-3.5" />
          <span>Canvas</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('settings')}
          className={`flex-1 py-2 px-3 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
            mobileTab === 'settings'
              ? 'bg-white dark:bg-slate-800 text-[#0066ff] dark:text-blue-400 shadow-xs'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Settings className="h-3.5 w-3.5" />
          <span>Settings</span>
        </button>
      </div>
      
      {/* Responsive Main Editor Workspace (3 columns desktop, tabs on mobile/tablet) */}
      <div className="flex flex-1 overflow-hidden">
        {/* VERY LEFT: Slide List Sidebar */}
        <aside className={`w-full lg:w-64 border-r border-slate-200/80 dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-950 flex flex-col shrink-0 ${mobileTab === 'slides' ? 'flex' : 'hidden lg:flex'}`}>
          {/* Top Actions */}
          <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 space-y-2 bg-white dark:bg-slate-900/50">
            <Button onClick={handleAddSlide} disabled={isSaving} className="w-full bg-[#0066ff] hover:bg-blue-700 text-white rounded-xl shadow-md shadow-blue-500/20 font-bold py-2.5">
              <Plus className="mr-2 h-4 w-4" /> Add Slide
            </Button>
            <Button onClick={() => setIsImportOpen(true)} disabled={isSaving} variant="outline" className="w-full border-dashed rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300">
              <FileUp className="mr-2 h-4 w-4" /> Import PPTX / PDF
            </Button>
          </div>

          {/* Slide Cards List (Matching Image 1: Number Outside Left) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {slides.map((slide, index) => {
              const isActive = activeSlideId === slide.id
              return (
                <div key={slide.id} className="flex items-center gap-3 w-full group">
                  {/* Slide Index Number Outside Left */}
                  <span className={`text-xs font-bold w-4 text-right shrink-0 ${isActive ? 'text-[#0066ff] dark:text-blue-400 font-black' : 'text-slate-400 dark:text-slate-500'}`}>
                    {index + 1}
                  </span>

                  {/* Thumbnail Card Box */}
                  <div
                    onClick={() => { setActiveSlideId(slide.id); setMobileTab('canvas') }}
                    className={`relative flex-1 p-3 rounded-2xl cursor-pointer transition-all duration-200 bg-white dark:bg-slate-900 flex flex-col justify-between min-h-[90px] ${
                      isActive
                        ? 'border-2 border-[#0066ff] shadow-md shadow-blue-500/15'
                        : 'border border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 shadow-xs'
                    }`}
                  >
                    <div className="font-semibold text-xs line-clamp-2 text-slate-800 dark:text-slate-200 leading-snug">
                      {slide.question_text || 'Empty Question'}
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-medium pt-2 mt-2 border-t border-slate-100 dark:border-slate-800/80">
                      <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 truncate">
                        <SlideTypeIcon type={slide.type} className="h-3 w-3 text-[#0066ff] dark:text-blue-400 shrink-0" />
                        <span className="truncate">{slideTypeLabel(slide.type)}</span>
                      </div>

                      {/* Floating Reorder & Delete Buttons */}
                      <div className="opacity-0 group-hover:opacity-100 flex items-center gap-0.5 transition-opacity bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm rounded-lg p-0.5 border border-slate-200/80 dark:border-slate-800 shadow-xs">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleReorderSlide(index, -1) }}
                          disabled={index === 0}
                          className="p-0.5 text-slate-500 hover:text-[#0066ff] disabled:opacity-30 rounded"
                          title="Move Up"
                        >
                          <span className="text-[10px] font-bold">↑</span>
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleReorderSlide(index, 1) }}
                          disabled={index === slides.length - 1}
                          className="p-0.5 text-slate-500 hover:text-[#0066ff] disabled:opacity-30 rounded"
                          title="Move Down"
                        >
                          <span className="text-[10px] font-bold">↓</span>
                        </button>
                        <button
                          onClick={(e) => handleDeleteSlide(e, slide.id)}
                          className="p-0.5 text-red-500 hover:text-red-600 rounded"
                          title="Delete Slide"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </aside>
        
        {/* CENTER: Slide Canvas Area */}
        <main className={`flex-1 bg-[#f5f7fa] dark:bg-slate-950 items-center justify-center p-4 sm:p-8 overflow-y-auto ${mobileTab === 'canvas' ? 'flex' : 'hidden lg:flex'}`}>
          {activeSlide && (
            <div className="w-full max-w-2xl bg-white dark:bg-slate-900 aspect-video rounded-2xl sm:rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.06)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.4)] border border-slate-200/80 dark:border-slate-800 flex flex-col p-5 sm:p-8 md:p-10 transition-all overflow-hidden">
              <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-center mb-4 sm:mb-6 text-slate-900 dark:text-white tracking-tight leading-snug">
                {activeSlide.question_text || 'Your question here'}
              </h2>
              <div className="flex-1 flex flex-col justify-center overflow-hidden">
                {renderSlidePreview()}
              </div>
            </div>
          )}
        </main>
          
        {/* VERY RIGHT: Settings Sidebar */}
        <aside className={`w-full lg:w-80 border-l border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 flex-col overflow-y-auto ${mobileTab === 'settings' ? 'flex' : 'hidden lg:flex'}`}>
            {activeSlide && (
              <div className="p-6 space-y-6">
                <div className="flex items-center gap-2.5 border-b border-slate-200/80 dark:border-slate-800/80 pb-4 mb-4">
                  <div className="h-7 w-7 rounded-lg bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center">
                    <Settings className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <h3 className="font-bold text-slate-800 dark:text-slate-200">Slide Settings</h3>
                </div>
                
                <div className="space-y-2.5">
                  <Label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">Slide Type</Label>
                  <Select value={activeSlide.type} onValueChange={handleTypeChange}>
                    <SelectTrigger className="h-11 bg-slate-50/90 dark:bg-slate-800/80 rounded-xl border-slate-200/90 dark:border-slate-700/80 hover:border-[#0066ff] dark:hover:border-blue-500 hover:bg-blue-50/30 transition-all font-semibold cursor-pointer">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="w-[var(--radix-select-trigger-width)] min-w-[220px] max-w-full z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl p-1.5 backdrop-blur-xl">
                      <div className="px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Interactive questions</div>
                      <SelectItem value="multiple-choice" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><BarChart className="h-4 w-4 text-[#0066ff]"/> Multiple Choice</div></SelectItem>
                      <SelectItem value="word-cloud" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><Type className="h-4 w-4 text-green-500"/> Word Cloud</div></SelectItem>
                      <SelectItem value="open-ended" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><MessageSquare className="h-4 w-4 text-rose-400"/> Open Ended</div></SelectItem>
                      <SelectItem value="scales" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4 text-indigo-400"/> Scales</div></SelectItem>
                      <SelectItem value="ranking" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><ListOrdered className="h-4 w-4 text-emerald-500"/> Ranking</div></SelectItem>
                      <SelectItem value="q-and-a" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><HelpCircle className="h-4 w-4 text-pink-400"/> Q&A</div></SelectItem>
                      <SelectItem value="guess-the-number" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><Hash className="h-4 w-4 text-amber-500"/> Guess the Number</div></SelectItem>
                      <SelectItem value="100-points" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><Target className="h-4 w-4 text-blue-400"/> 100 Points</div></SelectItem>
                      <SelectItem value="2x2-grid" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><Grid className="h-4 w-4 text-red-400"/> 2 x 2 Grid</div></SelectItem>
                      <SelectItem value="pin-on-image" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-violet-500"/> Pin on Image</div></SelectItem>
                      
                      <div className="px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mt-2 border-t border-slate-100 dark:border-slate-800">Quiz competitions</div>
                      <SelectItem value="select-answer" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><CheckSquare className="h-4 w-4 text-blue-600"/> Select Answer</div></SelectItem>
                      <SelectItem value="type-answer" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><Keyboard className="h-4 w-4 text-green-600"/> Type Answer</div></SelectItem>
                      
                      <div className="px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mt-2 border-t border-slate-100 dark:border-slate-800">Inbuilt content slides</div>
                      <SelectItem value="heading" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><Type className="h-4 w-4 text-slate-500"/> Heading</div></SelectItem>
                      <SelectItem value="paragraph" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><AlignLeft className="h-4 w-4 text-slate-500"/> Paragraph</div></SelectItem>
                      <SelectItem value="bullets" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><List className="h-4 w-4 text-slate-500"/> Bullet Points</div></SelectItem>
                      <SelectItem value="image" className="rounded-xl cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors py-2 px-2.5 font-medium"><div className="flex items-center gap-2"><ImageIcon className="h-4 w-4 text-slate-500"/> Image Slide</div></SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2.5">
                  <Label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400">{activeSlide.type === 'heading' || activeSlide.type === 'paragraph' || activeSlide.type === 'bullets' || activeSlide.type === 'image' ? 'Slide Title' : 'Question'}</Label>
                  <Input 
                    value={activeSlide.question_text} 
                    onChange={(e) => handleUpdateSlide(activeSlide.id, { question_text: e.target.value })}
                    placeholder="Enter title / question"
                    className="h-11 rounded-xl border-slate-200/90 dark:border-slate-700/80 focus:border-[#0066ff] hover:border-slate-300 transition-all font-medium text-slate-900 dark:text-white"
                  />
                </div>

                {/* Slide Question Timer Settings */}
                <div className="space-y-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  <Label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center justify-between">
                    <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" /> Question Timer</span>
                    <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 font-bold">
                      {(activeSlide.timer_seconds ?? 30) === 0 ? 'No Limit' : `${activeSlide.timer_seconds ?? 30}s`}
                    </span>
                  </Label>
                  <Select 
                    value={String(activeSlide.timer_seconds ?? 30)} 
                    onValueChange={(val) => {
                      const sec = parseInt(val || '30')
                      handleUpdateSlide(activeSlide.id, { timer_seconds: sec })
                    }}
                  >
                    <SelectTrigger className="h-11 bg-slate-50/90 dark:bg-slate-800/80 rounded-xl border-slate-200/90 dark:border-slate-700/80 hover:border-[#0066ff] dark:hover:border-blue-500 font-semibold cursor-pointer">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl">
                      <SelectItem value="10">10 seconds (Fast)</SelectItem>
                      <SelectItem value="15">15 seconds</SelectItem>
                      <SelectItem value="30">30 seconds (Default)</SelectItem>
                      <SelectItem value="45">45 seconds</SelectItem>
                      <SelectItem value="60">60 seconds (1 minute)</SelectItem>
                      <SelectItem value="90">90 seconds (1.5 mins)</SelectItem>
                      <SelectItem value="120">120 seconds (2 mins)</SelectItem>
                      <SelectItem value="180">180 seconds (3 mins)</SelectItem>
                      <SelectItem value="0">Unlimited / No Timer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {renderTypeSettings()}
              </div>
            )}
          </aside>
        </div>

      {/* Simulated PPT Import Modal */}
      {isImportOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-7 w-full max-w-md shadow-2xl flex flex-col gap-4 animate-in zoom-in-95 duration-200 ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
            <h3 className="text-xl font-bold">Import PPTX / PDF Presentation</h3>
            <p className="text-sm text-slate-500">Upload your own PowerPoint presentation (.pptx) or PDF document to import its pages as slides.</p>
            
            {importProgress > 0 ? (
              <div className="space-y-3 py-4">
                <div className="h-2.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-600 rounded-full transition-all duration-300" style={{ width: `${importProgress}%` }} />
                </div>
                <p className="text-sm text-indigo-600 dark:text-indigo-400 font-medium text-center animate-pulse">{importStatus}</p>
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer hover:border-indigo-400 transition-colors">
                <input type="file" accept=".pptx,.pdf" onChange={handleFileChange} className="hidden" id="ppt-upload" />
                <label htmlFor="ppt-upload" className="flex flex-col items-center cursor-pointer text-center">
                  <FileUp className="h-10 w-10 text-slate-400 mb-2" />
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    {importingFile ? importingFile.name : 'Click to select a file'}
                  </span>
                  <span className="text-xs text-slate-400 mt-1">Accepts PPTX or PDF</span>
                </label>
              </div>
            )}
            
            <div className="flex gap-2 justify-end mt-2">
              <Button variant="ghost" onClick={() => { setIsImportOpen(false); setImportingFile(null) }} disabled={isSaving}>Cancel</Button>
              <Button onClick={handleImportSubmit} disabled={!importingFile || isSaving} className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl">
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                Import Slides
              </Button>
            </div>
          </div>
        </div>
      )}
      {isDeleteConfirmOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-7 w-full max-w-md shadow-2xl flex flex-col gap-4 animate-in zoom-in-95 duration-200 ring-1 ring-black/[0.03] dark:ring-white/[0.05]">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-2xl bg-red-50 dark:bg-red-950/50 flex items-center justify-center text-red-600 shrink-0">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Delete Presentation?</h3>
                <p className="text-xs text-slate-500 font-medium">This action cannot be undone.</p>
              </div>
            </div>
            
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Are you sure you want to delete <span className="font-bold text-slate-900 dark:text-white">&quot;{title}&quot;</span>? All slides and response data will be permanently removed.
            </p>

            <div className="flex gap-2.5 justify-end mt-2">
              <Button 
                variant="outline" 
                onClick={() => setIsDeleteConfirmOpen(false)} 
                disabled={isSaving}
                className="rounded-xl font-semibold text-slate-600 dark:text-slate-300"
              >
                Cancel
              </Button>
              <Button 
                onClick={confirmDeletePresentation} 
                disabled={isSaving} 
                className="bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-md shadow-red-500/20"
              >
                {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <Trash2 className="h-4 w-4 mr-1.5" />}
                Delete Presentation
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
