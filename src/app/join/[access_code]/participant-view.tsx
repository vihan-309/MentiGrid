'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { v4 as uuidv4 } from 'uuid'
import Link from 'next/link'
import { createBrowserClient } from '@supabase/ssr'
import { submitResponse, deleteResponse, registerParticipant } from './actions'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { Loader2, CheckCircle2, ArrowUp, ArrowDown, ArrowLeft, X, Clock, LogOut } from 'lucide-react'
import { ThemeToggle } from '@/components/theme-toggle'

// ---- Option Parser Helpers ----
function parseOptionsArray(options: unknown, defaultFallback: string[] = []): string[] {
  if (!options) return defaultFallback
  if (Array.isArray(options)) return options
  if (typeof options === 'object' && options !== null && 'raw_options' in options && Array.isArray((options as { raw_options?: unknown }).raw_options)) {
    return (options as { raw_options: string[] }).raw_options
  }
  if (typeof options === 'string') {
    try {
      const parsed = JSON.parse(options)
      if (Array.isArray(parsed)) return parsed
      if (typeof parsed === 'object' && parsed !== null && 'raw_options' in parsed && Array.isArray(parsed.raw_options)) {
        return parsed.raw_options
      }
    } catch {
      // Ignore JSON parse errors
    }
  }
  return defaultFallback
}

function parseOptionsObject(options: unknown, defaultFallback: Record<string, unknown> = {}): Record<string, unknown> {
  if (!options) return defaultFallback
  if (typeof options === 'object' && options !== null && !Array.isArray(options)) {
    return options as Record<string, unknown>
  }
  if (typeof options === 'string') {
    try {
      const parsed = JSON.parse(options)
      if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      // Ignore JSON parse errors
    }
  }
  return defaultFallback
}

// ---- Standalone Form Components ----

function WordCloudForm({ isSubmitting, doSubmit }: { isSubmitting: boolean; doSubmit: (val: string) => Promise<void> }) {
  const [words, setWords] = useState(['', '', ''])
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const validWords = words.filter(w => w.trim().length > 0)
    if (validWords.length === 0) { toast.error('Please enter at least one word'); return }
    await doSubmit(validWords.join(','))
  }
  return (
    <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
      {[0, 1, 2].map((i) => (
        <Input 
          key={i} 
          placeholder={`Word ${i + 1} (optional)`} 
          value={words[i]}
          onChange={(e) => { const nw = [...words]; nw[i] = e.target.value; setWords(nw) }}
          className="h-14 sm:h-16 text-base sm:text-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-2xl focus-visible:ring-2 focus-visible:ring-[#0066ff] text-slate-900 dark:text-white touch-manipulation cursor-text"
          disabled={isSubmitting} 
          maxLength={20} 
          inputMode="text" 
          enterKeyHint="next" 
        />
      ))}
      <Button type="submit" disabled={isSubmitting} className="h-14 sm:h-16 mt-2 w-full bg-[#0066ff] hover:bg-blue-700 text-white font-extrabold text-lg sm:text-xl rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-50 touch-manipulation">
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Submit Words'}
      </Button>
    </form>
  )
}

function OpenEndedForm({ isQA, isSubmitting, doSubmit }: { isQA?: boolean; isSubmitting: boolean; doSubmit: (val: string, msg?: string) => Promise<void> }) {
  const [response, setResponse] = useState('')
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!response.trim()) { toast.error('Please enter a response'); return }
    await doSubmit(response.trim(), isQA ? 'Question submitted!' : undefined)
  }
  return (
    <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
      <textarea 
        placeholder={isQA ? "Type your question here..." : "Type your response here..."} 
        value={response}
        onChange={(e) => setResponse(e.target.value)}
        className="min-h-[140px] sm:min-h-[180px] p-4 sm:p-5 text-base sm:text-xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-2xl focus-visible:ring-2 focus-visible:ring-[#0066ff] focus-visible:outline-none resize-none text-slate-900 dark:text-white placeholder:text-slate-400 touch-manipulation cursor-text"
        disabled={isSubmitting} 
        maxLength={500} 
      />
      <Button type="submit" disabled={isSubmitting} className="h-14 sm:h-16 w-full bg-[#0066ff] hover:bg-blue-700 text-white font-extrabold text-lg sm:text-xl rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-50 touch-manipulation">
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : isQA ? 'Submit Question' : 'Submit Response'}
      </Button>
    </form>
  )
}

function ScalesForm({ activeSlide, isSubmitting, doSubmit }: { activeSlide: Record<string, unknown> | null; isSubmitting: boolean; doSubmit: (val: string) => Promise<void> }) {
  const slideId = activeSlide?.id as string | undefined
  const [prevSlideId, setPrevSlideId] = useState(slideId)
  const [selected, setSelected] = useState<number | null>(null)

  if (slideId !== prevSlideId) {
    setPrevSlideId(slideId)
    setSelected(null)
  }

  const opts = parseOptionsObject(activeSlide?.options, {})
  const steps = typeof opts.steps === 'number' ? opts.steps : 5

  const handleSubmit = async () => {
    if (selected === null) { toast.error('Please select a value'); return }
    await doSubmit(String(selected))
  }

  const handleSelect = (val: number) => {
    setSelected(val)
  }

  return (
    <div className="w-full flex flex-col gap-6">
      <div className="flex justify-between text-xs sm:text-sm text-slate-500 font-semibold px-1">
        <span className="truncate max-w-[45%] text-left">{String(opts.min_label || '1 (Strongly Disagree)')}</span>
        <span className="truncate max-w-[45%] text-right">{String(opts.max_label || `${steps} (Strongly Agree)`)}</span>
      </div>
      <div className="flex gap-2 justify-center flex-wrap">
        {Array.from({ length: steps }, (_, i) => i + 1).map((val) => (
          <button 
            key={val} 
            type="button" 
            onClick={() => handleSelect(val)}
            onTouchEnd={(e) => {
              e.preventDefault()
              handleSelect(val)
            }}
            className={`flex-1 min-w-[44px] max-w-[64px] h-14 sm:h-16 rounded-2xl border-2 font-black text-xl sm:text-2xl transition-all cursor-pointer touch-manipulation select-none active:scale-90 flex items-center justify-center ${
              selected === val
                ? 'border-[#0066ff] bg-[#0066ff] text-white scale-105 shadow-lg shadow-blue-500/25'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-blue-400'
            }`}
            disabled={isSubmitting}
          >
            {val}
          </button>
        ))}
      </div>
      <Button 
        onClick={handleSubmit} 
        disabled={isSubmitting || selected === null}
        className="h-14 sm:h-16 w-full bg-[#0066ff] hover:bg-blue-700 text-white font-extrabold text-lg sm:text-xl rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-50 touch-manipulation"
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Submit Rating'}
      </Button>
    </div>
  )
}

function RankingForm({ activeSlide, isSubmitting, doSubmit }: { activeSlide: Record<string, unknown> | null; isSubmitting: boolean; doSubmit: (val: string) => Promise<void> }) {
  const slideId = activeSlide?.id as string | undefined
  const items = useMemo(() => {
    return parseOptionsArray(activeSlide?.options, ['Item 1', 'Item 2', 'Item 3'])
  }, [activeSlide?.options])

  const [prevSlideId, setPrevSlideId] = useState(slideId)
  const [ranking, setRanking] = useState<string[]>(items)

  if (slideId !== prevSlideId) {
    setPrevSlideId(slideId)
    setRanking(items)
  }
  
  const moveItem = (index: number, direction: -1 | 1) => {
    if ((index === 0 && direction === -1) || (index === ranking.length - 1 && direction === 1)) return
    const newRanking = [...ranking]
    const temp = newRanking[index]
    newRanking[index] = newRanking[index + direction]
    newRanking[index + direction] = temp
    setRanking(newRanking)
  }

  const handleSubmit = async () => {
    const rankOrder = ranking.map(item => items.indexOf(item)).join(',')
    await doSubmit(rankOrder)
  }

  return (
    <div className="w-full flex flex-col gap-4">
      <p className="text-sm text-slate-500 text-center font-medium">Reorder items to rank them</p>
      <div className="space-y-3">
        {ranking.map((item, i) => (
          <div key={`${item}-${i}`} className="flex items-center gap-3 p-4 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-2xl shadow-sm touch-manipulation">
            <span className="text-2xl font-black text-[#0066ff] dark:text-blue-400 w-8 text-center">{i + 1}</span>
            <span className="flex-1 font-bold text-base sm:text-xl text-slate-800 dark:text-slate-100">{item}</span>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                disabled={i === 0 || isSubmitting}
                onClick={() => moveItem(i, -1)}
                onTouchEnd={(e) => { e.preventDefault(); moveItem(i, -1); }}
                className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-blue-100 dark:hover:bg-slate-700 active:scale-95 disabled:opacity-30 disabled:pointer-events-none touch-manipulation cursor-pointer"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
              <button
                type="button"
                disabled={i === ranking.length - 1 || isSubmitting}
                onClick={() => moveItem(i, 1)}
                onTouchEnd={(e) => { e.preventDefault(); moveItem(i, 1); }}
                className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-blue-100 dark:hover:bg-slate-700 active:scale-95 disabled:opacity-30 disabled:pointer-events-none touch-manipulation cursor-pointer"
              >
                <ArrowDown className="h-5 w-5" />
              </button>
            </div>
          </div>
        ))}
      </div>
      <Button 
        onClick={handleSubmit} 
        disabled={isSubmitting}
        className="h-14 sm:h-16 w-full bg-[#0066ff] hover:bg-blue-700 text-white font-extrabold text-lg sm:text-xl rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer touch-manipulation"
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Submit Ranking'}
      </Button>
    </div>
  )
}

function GuessNumberForm({ activeSlide, isSubmitting, doSubmit }: { activeSlide: Record<string, unknown> | null; isSubmitting: boolean; doSubmit: (val: string) => Promise<void> }) {
  const slideId = activeSlide?.id as string | undefined
  const [prevSlideId, setPrevSlideId] = useState(slideId)
  const [guess, setGuess] = useState('')

  if (slideId !== prevSlideId) {
    setPrevSlideId(slideId)
    setGuess('')
  }

  const opts = parseOptionsObject(activeSlide?.options, {})
  const minVal = typeof opts.min === 'number' ? opts.min : 0
  const maxVal = typeof opts.max === 'number' ? opts.max : 100

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!guess) { toast.error('Please enter a number'); return }
    const num = parseInt(guess)
    if (isNaN(num)) { toast.error('Please enter a valid number'); return }
    if (num < minVal || num > maxVal) {
      toast.error(`Number must be between ${minVal} and ${maxVal}`)
      return
    }
    await doSubmit(String(num))
  }

  return (
    <form onSubmit={handleSubmit} className="w-full flex flex-col gap-5">
      <p className="text-center text-slate-500 font-semibold text-sm">
        Enter a number between <span className="text-slate-900 dark:text-white font-bold">{minVal}</span> and <span className="text-slate-900 dark:text-white font-bold">{maxVal}</span>
      </p>

      <div className="relative w-full">
        <Input 
          type="number" 
          inputMode="decimal"
          value={guess} 
          onChange={(e) => setGuess(e.target.value)}
          min={minVal} 
          max={maxVal}
          className="h-16 sm:h-20 text-center text-3xl sm:text-4xl font-extrabold bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-700 rounded-2xl focus-visible:ring-2 focus-visible:ring-[#0066ff] text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-600 transition-all cursor-text touch-manipulation"
          disabled={isSubmitting} 
          placeholder="0"
        />
      </div>

      <Button 
        type="submit" 
        disabled={isSubmitting || !guess}
        className="h-14 sm:h-16 w-full bg-[#0066ff] hover:bg-blue-700 text-white font-extrabold text-lg sm:text-xl rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-50 touch-manipulation"
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Submit Guess'}
      </Button>
    </form>
  )
}

function HundredPointsForm({ activeSlide, isSubmitting, doSubmit }: { activeSlide: Record<string, unknown> | null; isSubmitting: boolean; doSubmit: (val: string) => Promise<void> }) {
  const slideId = activeSlide?.id as string | undefined
  const categories = useMemo(() => {
    return parseOptionsArray(activeSlide?.options, ['Category A', 'Category B', 'Category C'])
  }, [activeSlide?.options])

  const [prevSlideId, setPrevSlideId] = useState(slideId)
  const [points, setPoints] = useState<number[]>(categories.map(() => 0))

  if (slideId !== prevSlideId) {
    setPrevSlideId(slideId)
    setPoints(categories.map(() => 0))
  }

  const totalUsed = points.reduce((a, b) => a + b, 0)
  const remaining = 100 - totalUsed

  const handleChange = (index: number, value: string) => {
    const num = Math.max(0, parseInt(value) || 0)
    const newPoints = [...points]
    newPoints[index] = num
    setPoints(newPoints)
  }

  const handleSubmit = async () => {
    if (totalUsed !== 100) { toast.error(`You must distribute exactly 100 points. Currently: ${totalUsed}`); return }
    await doSubmit(points.join(','))
  }

  return (
    <div className="w-full flex flex-col gap-4">
      <div className={`text-center font-black text-2xl ${remaining === 0 ? 'text-emerald-600 dark:text-emerald-400' : remaining < 0 ? 'text-red-600 dark:text-red-400' : 'text-[#0066ff] dark:text-blue-400'}`}>
        {remaining} points remaining
      </div>
      <div className="space-y-3">
        {categories.map((cat: string, i: number) => (
          <div key={i} className="flex items-center gap-3 p-3.5 bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs">
            <span className="flex-1 font-bold text-base sm:text-xl text-slate-800 dark:text-slate-200">{cat}</span>
            <Input 
              type="number" 
              inputMode="decimal"
              min={0} 
              max={100} 
              value={points[i] || ''} 
              onChange={(e) => handleChange(i, e.target.value)}
              className="w-20 sm:w-24 h-12 sm:h-14 text-center font-extrabold text-xl sm:text-2xl rounded-xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white touch-manipulation cursor-text" 
              disabled={isSubmitting} 
              placeholder="0"
            />
          </div>
        ))}
      </div>
      <Button 
        onClick={handleSubmit} 
        disabled={isSubmitting || totalUsed !== 100}
        className="h-14 sm:h-16 w-full bg-[#0066ff] hover:bg-blue-700 text-white font-extrabold text-lg sm:text-xl rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-50 touch-manipulation"
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Submit Points'}
      </Button>
    </div>
  )
}

function GridForm({ activeSlide, isSubmitting, doSubmit }: { activeSlide: Record<string, unknown> | null; isSubmitting: boolean; doSubmit: (val: string) => Promise<void> }) {
  const slideId = activeSlide?.id as string | undefined
  const [prevSlideId, setPrevSlideId] = useState(slideId)
  const [pin, setPin] = useState<{ x: number; y: number } | null>(null)

  if (slideId !== prevSlideId) {
    setPrevSlideId(slideId)
    setPin(null)
  }

  const opts = parseOptionsObject(activeSlide?.options, {})

  const handleTouchOrClick = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const clientX = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as React.MouseEvent).clientX
    const clientY = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as React.MouseEvent).clientY
    const x = Math.round(((clientX - rect.left) / rect.width) * 100) / 100
    const y = Math.round(((1 - (clientY - rect.top) / rect.height)) * 100) / 100
    setPin({ x, y })
  }

  const handleSubmit = async () => {
    if (!pin) { toast.error('Please tap the grid to place your pin'); return }
    await doSubmit(`${pin.x},${pin.y}`)
  }

  return (
    <div className="w-full flex flex-col gap-4 items-center">
      <p className="text-sm text-slate-500 text-center font-medium">Tap on the grid to place your pin</p>
      <div 
        className="relative w-full max-w-sm aspect-square border-2 border-slate-300 dark:border-slate-600 rounded-2xl cursor-crosshair bg-white dark:bg-slate-900 overflow-hidden touch-none select-none" 
        onClick={handleTouchOrClick}
        onTouchStart={handleTouchOrClick}
      >
        <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
          <div className="border-r border-b border-slate-200 dark:border-slate-700" />
          <div className="border-b border-slate-200 dark:border-slate-700" />
          <div className="border-r border-slate-200 dark:border-slate-700" />
          <div />
        </div>
        {pin && (
          <div className="absolute w-7 h-7 -translate-x-1/2 translate-y-1/2 bg-[#0066ff] border-2 border-white rounded-full shadow-lg z-10 transition-all pointer-events-none"
            style={{ left: `${pin.x * 100}%`, bottom: `${pin.y * 100}%` }} />
        )}
      </div>
      <div className="flex justify-between w-full max-w-sm text-xs font-bold text-slate-400">
        <span>{String(opts.x_left || 'Low X')}</span>
        <span>{String(opts.x_right || 'High X')}</span>
      </div>
      <div className="flex justify-between w-full max-w-sm text-xs font-bold text-slate-400">
        <span className="self-end">{String(opts.y_bottom || 'Low Y')}</span>
        <span className="self-start">{String(opts.y_top || 'High Y')}</span>
      </div>
      <Button 
        onClick={handleSubmit} 
        disabled={isSubmitting || !pin}
        className="h-14 w-full bg-[#0066ff] hover:bg-blue-700 text-white text-lg font-extrabold rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-50 touch-manipulation"
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Submit Pin'}
      </Button>
    </div>
  )
}

function PinOnImageForm({ activeSlide, isSubmitting, doSubmit }: { activeSlide: Record<string, unknown> | null; isSubmitting: boolean; doSubmit: (val: string) => Promise<void> }) {
  const slideId = activeSlide?.id as string | undefined
  const [prevSlideId, setPrevSlideId] = useState(slideId)
  const [pin, setPin] = useState<{ x: number; y: number } | null>(null)

  if (slideId !== prevSlideId) {
    setPrevSlideId(slideId)
    setPin(null)
  }

  const opts = parseOptionsObject(activeSlide?.options, {})

  const handleTouchOrClick = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const clientX = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientX : (e as React.MouseEvent).clientX
    const clientY = 'touches' in e && e.touches.length > 0 ? e.touches[0].clientY : (e as React.MouseEvent).clientY
    const x = Math.round(((clientX - rect.left) / rect.width) * 100) / 100
    const y = Math.round(((clientY - rect.top) / rect.height) * 100) / 100
    setPin({ x, y })
  }

  const handleSubmit = async () => {
    if (!pin) { toast.error('Please tap on the image to place your pin'); return }
    await doSubmit(`${pin.x},${pin.y}`)
  }

  return (
    <div className="w-full flex flex-col gap-4 items-center">
      <p className="text-sm text-slate-500 text-center font-medium">Tap anywhere on the image to place your pin</p>
      {opts.image_url ? (
        <div 
          className="relative w-full max-w-md aspect-video border-2 border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden cursor-crosshair bg-slate-900 touch-none select-none"
          onClick={handleTouchOrClick}
          onTouchStart={handleTouchOrClick}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={String(opts.image_url)} alt="Pin target" className="w-full h-full object-contain pointer-events-none" />
          {pin && (
            <div 
              className="absolute w-8 h-8 -translate-x-1/2 -translate-y-1/2 bg-[#0066ff] border-2 border-white rounded-full shadow-lg z-10 pointer-events-none flex items-center justify-center"
              style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
            >
              <div className="w-2 h-2 rounded-full bg-white animate-ping" />
            </div>
          )}
        </div>
      ) : (
        <div className="p-8 text-center text-slate-400 bg-slate-100 dark:bg-slate-800 rounded-2xl w-full">Image not configured for this slide</div>
      )}
      <Button 
        onClick={handleSubmit} 
        disabled={isSubmitting || !pin}
        className="h-14 w-full bg-[#0066ff] hover:bg-blue-700 text-white text-lg font-extrabold rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-50 touch-manipulation"
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Submit Pin Location'}
      </Button>
    </div>
  )
}

function SelectAnswerForm({ activeSlide, isSubmitting, doSubmit }: { activeSlide: Record<string, unknown> | null; isSubmitting: boolean; doSubmit: (val: string) => Promise<void> }) {
  const options = parseOptionsArray(activeSlide?.options, [])
  return (
    <div className="w-full flex flex-col gap-3.5 sm:gap-4">
      {options.map((opt: string, i: number) => (
        <Button 
          key={i} 
          variant="outline" 
          type="button"
          className="h-auto py-4 sm:py-5 px-6 text-base sm:text-xl font-bold justify-start text-left bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-[#0066ff] dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 whitespace-normal rounded-2xl shadow-xs transition-all text-slate-800 dark:text-slate-200 touch-manipulation cursor-pointer"
          onClick={() => doSubmit(opt)} 
          disabled={isSubmitting}
        >
          <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-extrabold text-sm mr-3 text-slate-500 shrink-0">
            {String.fromCharCode(65 + i)}
          </span>
          {opt}
        </Button>
      ))}
    </div>
  )
}

function QuizForm({ activeSlide, isSubmitting, doSubmit }: { activeSlide: Record<string, unknown> | null; isSubmitting: boolean; doSubmit: (val: string) => Promise<void> }) {
  const slideId = activeSlide?.id as string | undefined
  const [prevSlideId, setPrevSlideId] = useState(slideId)
  const [answer, setAnswer] = useState('')

  if (slideId !== prevSlideId) {
    setPrevSlideId(slideId)
    setAnswer('')
  }

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (!answer.trim()) { toast.error('Please type an answer'); return }
    await doSubmit(answer.trim())
  }

  return (
    <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
      <Input
        placeholder="Type your answer here..."
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        className="h-16 text-xl font-bold border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded-2xl focus-visible:ring-2 focus-visible:ring-[#0066ff] text-slate-900 dark:text-white"
        disabled={isSubmitting}
        maxLength={100}
      />
      <Button 
        type="submit" 
        disabled={isSubmitting || !answer.trim()}
        className="h-14 w-full bg-[#0066ff] hover:bg-blue-700 text-white font-extrabold text-lg rounded-2xl shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-50"
      >
        {isSubmitting ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Submit Answer'}
      </Button>
    </form>
  )
}

export function ParticipantView({ 
  presentation, 
  slides,
  supabaseUrl,
  supabaseAnonKey
}: { 
  presentation: Record<string, unknown>
  slides: Record<string, unknown>[]
  supabaseUrl?: string
  supabaseAnonKey?: string
}) {
  const [currentSlideIndex, setCurrentSlideIndex] = useState(
    typeof presentation.current_slide_index === 'number' ? presentation.current_slide_index : 0
  )
  const [isPresenting, setIsPresenting] = useState(
    typeof presentation.is_presenting === 'boolean' ? presentation.is_presenting : false
  )

  const [sessionId] = useState<string>(() => {
    if (typeof window === 'undefined') return ''
    let sid = localStorage.getItem('vibepoll_session_id')
    if (!sid) {
      sid = uuidv4()
      localStorage.setItem('vibepoll_session_id', sid)
    }
    return sid
  })

  const [hasAnswered, setHasAnswered] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {}
    const answeredStr = localStorage.getItem(`vibepoll_answered_${presentation.id}`)
    if (answeredStr) {
      try { return JSON.parse(answeredStr) } catch {}
    }
    return {}
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedbackState, setFeedbackState] = useState<'correct' | 'wrong' | null>(null)
  const [timeLeft, setTimeLeft] = useState(30)
  const [isTimeUp, setIsTimeUp] = useState(false)

  const sUrl = supabaseUrl || process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://dummy.supabase.co'
  const sKey = supabaseAnonKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy'
  const supabase = useMemo(() => {
    const isBrowser = typeof window !== 'undefined'
    return createBrowserClient(sUrl, sKey, {
      auth: {
        ...(!isBrowser
          ? {
              userStorage: {
                getItem: () => null,
                setItem: () => {},
                removeItem: () => {},
              },
            }
          : {}),
      },
      cookies: {
        encode: 'tokens-only',
        ...(!isBrowser
          ? {
              getAll() { return [] },
              setAll() {},
            }
          : {}),
      }
    })
  }, [sUrl, sKey])

  useEffect(() => {
    if (!sessionId) return
    const studentName = localStorage.getItem('vibepoll_student_name')
    const registrationNo = localStorage.getItem('vibepoll_registration_no')
    registerParticipant(String(presentation.id), sessionId, studentName, registrationNo)
  }, [presentation.id, sessionId])

  useEffect(() => {
    const channel = supabase.channel(`presentation:${presentation.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'presentations', filter: `id=eq.${presentation.id}` },
        (payload) => {
          if (payload.new) {
            if (typeof payload.new.current_slide_index === 'number') {
              setCurrentSlideIndex(payload.new.current_slide_index)
              setIsPresenting(true)
            }
            if (typeof payload.new.is_presenting === 'boolean') {
              setIsPresenting(payload.new.is_presenting)
            }
          }
        }
      ).subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [presentation.id, supabase])

  const activeSlide = slides[currentSlideIndex]
  const slideTimerSeconds = typeof activeSlide?.timer_seconds === 'number'
    ? activeSlide.timer_seconds
    : (typeof activeSlide?.options === 'object' && activeSlide?.options !== null && !Array.isArray(activeSlide?.options) && typeof (activeSlide.options as Record<string, unknown>).timer_seconds === 'number'
      ? (activeSlide.options as Record<string, unknown>).timer_seconds as number
      : 30)

  const getSlideTimer = (slide: Record<string, unknown> | undefined) => {
    if (typeof slide?.timer_seconds === 'number') return slide.timer_seconds
    if (typeof slide?.options === 'object' && slide?.options !== null && !Array.isArray(slide?.options) && typeof (slide.options as Record<string, unknown>).timer_seconds === 'number') return (slide.options as Record<string, unknown>).timer_seconds as number
    return 30
  }

  // Adjust timer state during render when currentSlideIndex changes
  const [prevSlideIndex, setPrevSlideIndex] = useState(currentSlideIndex)
  if (currentSlideIndex !== prevSlideIndex) {
    setPrevSlideIndex(currentSlideIndex)
    const slide = slides[currentSlideIndex]
    setTimeLeft(getSlideTimer(slide))
    setIsTimeUp(false)
  }

  useEffect(() => {
    const activeId = slides[currentSlideIndex]?.id as string | undefined
    const slide = slides[currentSlideIndex]
    const initialTimer = getSlideTimer(slide)

    if (!activeId || hasAnswered[activeId] || !isPresenting || initialTimer === 0) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setIsTimeUp(true)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [currentSlideIndex, slides, hasAnswered, isPresenting])

  const doSubmit = useCallback(async (responseValue: string, successMsg?: string) => {
    if (!activeSlide || isSubmitting) return
    const slideId = String(activeSlide.id)
    if (isTimeUp) {
      toast.error("Time has ended! You won't be able to answer this question.")
      return
    }
    setIsSubmitting(true)
    const studentName = typeof window !== 'undefined' ? localStorage.getItem('vibepoll_student_name') : null
    const registrationNo = typeof window !== 'undefined' ? localStorage.getItem('vibepoll_registration_no') : null
    const res = await submitResponse(slideId, String(presentation.id), sessionId, responseValue, studentName, registrationNo)
    if (res.success) {
      const newAnswered = { ...hasAnswered, [slideId]: true }
      setHasAnswered(newAnswered)
      localStorage.setItem(`vibepoll_answered_${presentation.id}`, JSON.stringify(newAnswered))
      toast.success(successMsg || 'Response submitted!')
    } else {
      toast.error(res.error || 'Failed to submit response')
      if (res.error === 'You have already answered this question.') {
        const newAnswered = { ...hasAnswered, [slideId]: true }
        setHasAnswered(newAnswered)
        localStorage.setItem(`vibepoll_answered_${presentation.id}`, JSON.stringify(newAnswered))
      }
    }
    setIsSubmitting(false)
  }, [activeSlide, isSubmitting, hasAnswered, presentation.id, sessionId, isTimeUp])

  const doSubmitWithFeedback = useCallback(async (responseValue: string) => {
    if (!activeSlide || isSubmitting) return
    const slideId = String(activeSlide.id)
    if (isTimeUp) {
      toast.error("Time has ended! You won't be able to answer this question.")
      return
    }
    setIsSubmitting(true)
    const studentName = typeof window !== 'undefined' ? localStorage.getItem('vibepoll_student_name') : null
    const registrationNo = typeof window !== 'undefined' ? localStorage.getItem('vibepoll_registration_no') : null
    const res = await submitResponse(slideId, String(presentation.id), sessionId, responseValue, studentName, registrationNo)
    if (res.success) {
      const newAnswered = { ...hasAnswered, [slideId]: true }
      setHasAnswered(newAnswered)
      localStorage.setItem(`vibepoll_answered_${presentation.id}`, JSON.stringify(newAnswered))

      const correctAnswer = activeSlide.correct_answer || (typeof activeSlide.options === 'object' && activeSlide.options !== null && !Array.isArray(activeSlide.options) ? (activeSlide.options as Record<string, unknown>).correct_answer : null)
      if (correctAnswer && (activeSlide.type === 'multiple-choice' || activeSlide.type === 'select-answer' || activeSlide.type === 'type-answer')) {
        const cleanResponse = responseValue.trim().toLowerCase()
        const cleanCorrect = String(correctAnswer).trim().toLowerCase()
        setFeedbackState(cleanResponse === cleanCorrect ? 'correct' : 'wrong')
      } else {
        setFeedbackState('correct')
      }

      setTimeout(() => setFeedbackState(null), 3500)
    } else {
      toast.error(res.error || 'Failed to submit response')
      if (res.error === 'You have already answered this question.') {
        const newAnswered = { ...hasAnswered, [slideId]: true }
        setHasAnswered(newAnswered)
        localStorage.setItem(`vibepoll_answered_${presentation.id}`, JSON.stringify(newAnswered))
      }
    }
    setIsSubmitting(false)
  }, [activeSlide, isSubmitting, hasAnswered, presentation.id, sessionId, isTimeUp])

  const handleDeleteResponse = useCallback(async () => {
    if (!activeSlide || isSubmitting) return
    const slideId = String(activeSlide.id)
    setIsSubmitting(true)
    const res = await deleteResponse(slideId, sessionId)
    if (res.success) {
      const newAnswered = { ...hasAnswered, [slideId]: false }
      setHasAnswered(newAnswered)
      localStorage.setItem(`vibepoll_answered_${presentation.id}`, JSON.stringify(newAnswered))
      toast.success('Response deleted! You can submit a new response now.')
    } else {
      toast.error(res.error || 'Failed to delete response')
    }
    setIsSubmitting(false)
  }, [activeSlide, isSubmitting, hasAnswered, presentation.id, sessionId])

  const renderForm = () => {
    if (!activeSlide) return null
    switch (activeSlide.type) {
      case 'multiple-choice': {
        const options = parseOptionsArray(activeSlide.options, [])
        return (
          <div className="w-full flex flex-col gap-3.5 sm:gap-4">
            {options.map((opt: string, i: number) => (
              <Button key={i} variant="outline" type="button"
                className="h-auto py-4 sm:py-5 px-6 text-base sm:text-xl md:text-2xl font-bold justify-start text-left bg-white dark:bg-slate-900 border-2 border-slate-200 dark:border-slate-800 hover:border-[#0047ab] dark:hover:border-blue-500 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 whitespace-normal rounded-[2rem] shadow-sm transition-all text-slate-800 dark:text-slate-200 touch-manipulation cursor-pointer"
                onClick={() => doSubmitWithFeedback(opt)} disabled={isSubmitting}>
                {opt}
              </Button>
            ))}
          </div>
        )
      }
      case 'word-cloud': return <WordCloudForm isSubmitting={isSubmitting} doSubmit={doSubmit} />
      case 'open-ended': return <OpenEndedForm isSubmitting={isSubmitting} doSubmit={doSubmit} />
      case 'q-and-a': return <OpenEndedForm isQA isSubmitting={isSubmitting} doSubmit={doSubmit} />
      case 'scales': return <ScalesForm activeSlide={activeSlide} isSubmitting={isSubmitting} doSubmit={doSubmit} />
      case 'ranking': return <RankingForm activeSlide={activeSlide} isSubmitting={isSubmitting} doSubmit={doSubmit} />
      case 'guess-the-number': return <GuessNumberForm activeSlide={activeSlide} isSubmitting={isSubmitting} doSubmit={doSubmit} />
      case '100-points': return <HundredPointsForm activeSlide={activeSlide} isSubmitting={isSubmitting} doSubmit={doSubmit} />
      case '2x2-grid': return <GridForm activeSlide={activeSlide} isSubmitting={isSubmitting} doSubmit={doSubmit} />
      case 'pin-on-image': return <PinOnImageForm activeSlide={activeSlide} isSubmitting={isSubmitting} doSubmit={doSubmit} />
      case 'select-answer': return <SelectAnswerForm activeSlide={activeSlide} isSubmitting={isSubmitting} doSubmit={doSubmitWithFeedback} />
      case 'type-answer': return <QuizForm activeSlide={activeSlide} isSubmitting={isSubmitting} doSubmit={doSubmitWithFeedback} />
      case 'heading': {
        const opts = parseOptionsObject(activeSlide.options, {})
        return (
          <div className="w-full text-center p-6 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-2">
            <p className="text-xl text-slate-500 font-medium">{String(opts.subtitle || '')}</p>
            <p className="text-xs text-indigo-500 font-semibold uppercase tracking-wider pt-4">Content Slide — Look at Presenter Screen</p>
          </div>
        )
      }
      case 'paragraph': {
        const opts = parseOptionsObject(activeSlide.options, {})
        return (
          <div className="w-full p-6 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-3">
            <p className="text-slate-600 dark:text-slate-350 text-lg leading-relaxed text-left whitespace-pre-wrap">{String(opts.text || '')}</p>
            <p className="text-xs text-indigo-550 font-semibold uppercase tracking-wider text-center pt-4 border-t border-slate-200/50 dark:border-slate-750/30">Content Slide — Look at Presenter Screen</p>
          </div>
        )
      }
      case 'bullets': {
        const items = parseOptionsArray(activeSlide.options, [])
        return (
          <div className="w-full p-6 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-4">
            <div className="space-y-2.5">
              {items.map((item: string, i: number) => (
                <div key={i} className="flex items-start gap-2 text-left">
                  <span className="h-2 w-2 rounded-full bg-indigo-500 mt-2 shrink-0" />
                  <span className="text-lg font-medium text-slate-700 dark:text-slate-200">{item}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-indigo-550 font-semibold uppercase tracking-wider text-center pt-4 border-t border-slate-200/50 dark:border-slate-750/30">Content Slide — Look at Presenter Screen</p>
          </div>
        )
      }
      case 'image': {
        const opts = parseOptionsObject(activeSlide.options, {})
        return (
          <div className="w-full p-6 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl space-y-4 flex flex-col items-center">
            {opts.image_url ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={String(opts.image_url)} alt="Slide content" className="max-w-full max-h-48 rounded-xl object-contain border border-slate-200 dark:border-slate-750" />
                {opts.caption && <p className="text-sm text-slate-500 italic text-center">{String(opts.caption)}</p>}
              </>
            ) : (
              <p className="text-slate-400">No image configured</p>
            )}
            <p className="text-xs text-indigo-550 font-semibold uppercase tracking-wider text-center pt-4 border-t border-slate-200/50 dark:border-slate-750/30 w-full">Content Slide — Look at Presenter Screen</p>
          </div>
        )
      }
      default: return <div className="w-full p-8 text-center text-slate-500 bg-slate-100 dark:bg-slate-800 rounded-2xl">This slide type is not yet supported.</div>
    }
  }

  const totalSlides = slides.length
  const slidesLeft = totalSlides - currentSlideIndex - 1

  const confettiItems = useMemo(() => Array.from({ length: 40 }).map((_, i) => {
    const rnd = ((i * 9301 + 49297) % 233280) / 233280
    const rnd2 = ((i * 12345 + 6789) % 233280) / 233280
    const rnd3 = ((i * 54321 + 9876) % 233280) / 233280
    return {
      width: `${6 + rnd * 10}px`,
      height: `${6 + rnd * 10}px`,
      backgroundColor: ['#22c55e', '#fbbf24', '#3b82f6', '#ec4899', '#a855f7', '#14b8a6'][i % 6],
      left: `${rnd2 * 100}%`,
      top: `-${rnd3 * 10}%`,
      animation: `confetti-fall ${1.5 + rnd * 2}s ease-out forwards`,
      animationDelay: `${rnd2 * 0.5}s`,
      opacity: 0.85,
    }
  }), [])

  return (
    <>
      {feedbackState === 'correct' && (
        <div className="fixed inset-0 z-50 pointer-events-none overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-green-500/20 via-emerald-400/10 to-transparent animate-pulse" />
          {confettiItems.map((style, i) => (
            <div
              key={i}
              className="absolute rounded-full"
              style={style}
            />
          ))}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-green-400/30 animate-ping" />
        </div>
      )}

      {feedbackState === 'wrong' && (
        <div className="fixed inset-0 z-50 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-b from-red-500/15 via-red-400/5 to-transparent animate-pulse" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 rounded-full border-4 border-red-400/40 animate-ping" />
        </div>
      )}

      <style jsx global>{`
        @keyframes confetti-fall {
          0% { transform: translateY(0) rotate(0deg) scale(1); opacity: 1; }
          100% { transform: translateY(100vh) rotate(720deg) scale(0.3); opacity: 0; }
        }
        @keyframes glow-pulse {
          0%, 100% { box-shadow: 0 0 20px rgba(34,197,94,0.3); }
          50% { box-shadow: 0 0 60px rgba(34,197,94,0.6); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-6px); }
          75% { transform: translateX(6px); }
        }
      `}</style>

      <header className="fixed top-0 w-full px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800/60 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md z-30 gap-2">
        <div className="flex items-center gap-2 shrink-0">
          <Link 
            href="/"
            className={buttonVariants({ variant: "ghost", size: "sm", className: "gap-1 px-2.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-full text-xs font-semibold" })}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Leave</span>
          </Link>
          <div className="flex items-center gap-1.5 font-extrabold text-base sm:text-xl text-[#0066ff] dark:text-blue-400 tracking-tight">
            <span>MentiGrid</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-bold border border-slate-200/60 dark:border-slate-700">
            <span className="text-blue-600 dark:text-blue-400">{currentSlideIndex + 1}/{totalSlides}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500 dark:text-slate-400">{slidesLeft} left</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {isTimeUp && isPresenting && activeSlide && !hasAnswered[String(activeSlide.id)] && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-top-4 duration-300 pointer-events-none">
          <div className="flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-red-400/40 dark:border-red-500/40 shadow-[0_10px_30px_rgba(239,68,68,0.25)] ring-1 ring-red-500/20 text-red-600 dark:text-red-400 font-extrabold text-xs tracking-tight">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping shrink-0" />
            <Clock className="h-4 w-4 text-red-500 animate-bounce shrink-0" />
            <span>Time&apos;s up for this question!</span>
          </div>
        </div>
      )}

      <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-8 py-24 sm:py-32 w-full max-w-3xl mx-auto min-h-[100dvh]">
        {!isPresenting ? (
          <div className="w-full flex flex-col items-center text-center p-8 bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-200/80 dark:border-slate-800 shadow-2xl animate-in fade-in zoom-in-95 duration-500 max-w-md">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 text-xs font-bold mb-4">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-ping" />
              <span>Session Joined · Code: <strong className="font-mono">{String(presentation.access_code)}</strong> · &quot;{String(presentation.title)}&quot;</span>
            </div>

            <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white mb-2 tracking-tight">
              You&apos;re all set!
            </h2>

            <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto mb-4 leading-relaxed font-medium">
              The host will begin shortly.
            </p>

            <div className="my-6 relative flex items-center justify-center">
              <div className="w-24 h-24 rounded-full bg-blue-500/10 dark:bg-blue-500/20 animate-ping absolute" />
              <div className="w-16 h-16 rounded-full bg-blue-500/20 dark:bg-blue-500/30 animate-pulse flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-blue-600 dark:bg-blue-400 shadow-lg" />
              </div>
            </div>

            <div className="mt-2 flex items-center justify-center gap-2 text-xs font-bold text-slate-400 dark:text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span>Waiting for presenter to start slide 1...</span>
            </div>

            <Link
              href="/"
              className="text-xs text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400 transition-colors flex items-center gap-1.5 mt-6 font-semibold underline underline-offset-4"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Leave session</span>
            </Link>
          </div>
        ) : !activeSlide ? (
          <div className="text-center p-8">
            <Loader2 className="h-10 w-10 animate-spin text-blue-600 mx-auto mb-4" />
            <h2 className="text-xl font-medium">Loading presentation...</h2>
          </div>
        ) : hasAnswered[String(activeSlide.id)] ? (
          <div
            className={`text-center p-8 rounded-[2.25rem] shadow-xl w-full flex flex-col items-center transition-all duration-500 ${
              feedbackState === 'correct'
                ? 'bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/40 dark:to-emerald-950/30 border-2 border-green-300 dark:border-green-700 shadow-green-200/60 dark:shadow-green-900/30'
                : feedbackState === 'wrong'
                ? 'bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/40 dark:to-rose-950/30 border-2 border-red-300 dark:border-red-700 shadow-red-200/60 dark:shadow-red-900/30'
                : 'bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-slate-200/50 dark:shadow-none'
            }`}
            style={feedbackState === 'correct' ? { animation: 'glow-pulse 1.5s ease-in-out 3' } : feedbackState === 'wrong' ? { animation: 'shake 0.5s ease-in-out 2' } : {}}
          >
            {feedbackState === 'correct' ? (
              <>
                <div className="h-20 w-20 bg-green-100 dark:bg-green-900/50 text-green-500 dark:text-green-400 rounded-full flex items-center justify-center mb-5">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Great job! 🎉</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Your response has been recorded!</p>
              </>
            ) : feedbackState === 'wrong' ? (
              <>
                <div className="h-20 w-20 bg-red-100 dark:bg-red-900/50 text-red-500 dark:text-red-400 rounded-full flex items-center justify-center mb-5">
                  <X className="h-10 w-10" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Not quite! 😅</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">Better luck on the next question!</p>
              </>
            ) : (
              <>
                <div className="h-20 w-20 bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center mb-5">
                  <CheckCircle2 className="h-10 w-10" />
                </div>
                <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">Response Submitted!</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-4">You have already answered this question.</p>
              </>
            )}

            <div className="mt-6 flex flex-col items-center gap-3 w-full">
              <Button
                variant="outline"
                size="sm"
                onClick={handleDeleteResponse}
                disabled={isSubmitting}
                className="rounded-full text-xs font-bold border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 transition-all cursor-pointer"
              >
                {isSubmitting ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : null}
                <span>Change / Retake Response</span>
              </Button>
            </div>

            <div className="mt-8 flex gap-2 justify-center">
              <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 rounded-full bg-blue-600 animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col items-center animate-in fade-in zoom-in-95 duration-300">
            {slideTimerSeconds > 0 && (
              <div className="mb-6 flex flex-col items-center">
                <div className={`relative w-20 h-20 flex items-center justify-center rounded-full transition-all duration-300 ${
                  timeLeft <= 5 ? 'animate-pulse scale-105' : ''
                }`}>
                  <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 64 64">
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      strokeWidth="4"
                      className="stroke-slate-200 dark:stroke-slate-800"
                      fill="none"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="26"
                      strokeWidth="4.5"
                      strokeDasharray={163.36}
                      strokeDashoffset={163.36 * (1 - timeLeft / slideTimerSeconds)}
                      strokeLinecap="round"
                      className={`transition-all duration-1000 ease-linear ${
                        timeLeft > Math.floor(slideTimerSeconds / 2)
                          ? 'stroke-emerald-500'
                          : timeLeft > 5
                          ? 'stroke-amber-500'
                          : 'stroke-red-500'
                      }`}
                      fill="none"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={`text-xl font-black font-mono tracking-tighter ${
                      timeLeft > Math.floor(slideTimerSeconds / 2)
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : timeLeft > 5
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}>
                      {timeLeft}s
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Left</span>
                  </div>
                </div>
              </div>
            )}

            <h1 className="text-2xl md:text-4xl font-extrabold text-center mb-8 md:mb-12 text-slate-900 dark:text-white leading-tight">
              {String(activeSlide.question_text || '')}
            </h1>

            {isTimeUp ? (
              <div className="w-full p-8 text-center bg-red-50 dark:bg-red-950/40 border-2 border-red-200 dark:border-red-800 rounded-3xl space-y-3">
                <div className="mx-auto w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/60 flex items-center justify-center text-red-500">
                  <Clock className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-extrabold text-red-700 dark:text-red-300">Time&apos;s Up! ⏱️</h3>
                <p className="text-xs font-semibold text-red-600/80 dark:text-red-400/80 max-w-xs mx-auto">
                  The {slideTimerSeconds > 0 ? `${slideTimerSeconds}-second` : ''} timer for this question has expired. Please wait for the presenter to switch to the next slide.
                </p>
              </div>
            ) : (
              renderForm()
            )}
          </div>
        )}
      </main>
    </>
  )
}
