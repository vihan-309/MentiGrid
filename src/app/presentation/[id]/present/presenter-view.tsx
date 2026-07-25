'use client'

import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { Button } from '@/components/ui/button'
import { ChevronLeft, ChevronRight, Maximize, X, Users, Download, ClipboardList, ChevronDown, Clock, Copy, QrCode, RotateCcw } from 'lucide-react'
import { updateCurrentSlide, resetPresentation } from './actions'
import { QRCodeSVG } from 'qrcode.react'
import { ThemeToggle } from '@/components/theme-toggle'
import { downloadPresentationJSON } from '@/lib/export-presentation'
import { downloadAttendanceCSV } from '@/lib/export-attendance'
import { toast } from 'sonner'

const COLORS = ['#0066cc', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#f97316', '#eab308', '#22c55e']

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function PresenterView({ presentation, slides, supabaseUrl, supabaseAnonKey }: { presentation: { id: string; title?: string; current_slide_index?: number; [key: string]: any }, slides: any[], supabaseUrl: string, supabaseAnonKey: string }) {
  const [currentIndex, setCurrentIndex] = useState((presentation.current_slide_index as number) || 0)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [responses, setResponses] = useState<any[]>([])
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [allResponses, setAllResponses] = useState<any[]>([])
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [participants, setParticipants] = useState<any[]>([])
  const [showParticipantsList, setShowParticipantsList] = useState(false)
  const [timerLeft, setTimerLeft] = useState(30)
  const [isResetting, setIsResetting] = useState(false)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const router = useRouter()
  const supabase = useMemo(() => {
    const isBrowser = typeof window !== 'undefined'
    return createBrowserClient(supabaseUrl, supabaseAnonKey, {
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
  }, [supabaseUrl, supabaseAnonKey])

  const notifiedSessionsRef = useRef<Set<string>>(new Set())
  const isInitialLoadRef = useRef(true)

  const notifyNewParticipant = (name?: string, regNo?: string) => {
    const displayName = name && name !== 'Student' && name !== 'Anonymous' ? name : (regNo ? `Student (${regNo})` : 'A new participant')
    toast.info(`🎉 ${displayName} joined the presentation!`, {
      duration: 4000,
    })
  }

  const activeSlide = slides[currentIndex]
  // Read timer from dedicated column first, then fallback to options.timer_seconds, then default 30
  const slideTimerSeconds = typeof activeSlide?.timer_seconds === 'number'
    ? activeSlide.timer_seconds
    : (typeof activeSlide?.options === 'object' && activeSlide?.options !== null && !Array.isArray(activeSlide?.options) && typeof (activeSlide.options as Record<string, unknown>).timer_seconds === 'number'
      ? (activeSlide.options as Record<string, unknown>).timer_seconds as number
      : 30)

  // Helper to get timer for a slide
  const getSlideTimer = (slide: Record<string, unknown> | undefined) => {
    if (typeof slide?.timer_seconds === 'number') return slide.timer_seconds
    if (typeof slide?.options === 'object' && slide?.options !== null && !Array.isArray(slide?.options) && typeof (slide.options as Record<string, unknown>).timer_seconds === 'number') return (slide.options as Record<string, unknown>).timer_seconds as number
    return 30
  }

  // Adjust timer state during render when slide changes
  const [prevCurrentIndex, setPrevCurrentIndex] = useState(currentIndex)
  if (currentIndex !== prevCurrentIndex) {
    setPrevCurrentIndex(currentIndex)
    const slide = slides[currentIndex]
    setTimerLeft(getSlideTimer(slide))
  }

  // Synchronize active slide index with Supabase
  useEffect(() => {
    updateCurrentSlide(presentation.id as string, currentIndex)
  }, [currentIndex, presentation.id])

  useEffect(() => {
    const slide = slides[currentIndex]
    const initialTimer = getSlideTimer(slide)

    if (initialTimer === 0) return

    const interval = setInterval(() => {
      setTimerLeft((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(interval)
  }, [currentIndex, slides])

  // Helper to strip metadata prefix like "[REG|NAME]:::"
  const getCleanValue = (val: unknown) => {
    if (typeof val !== 'string') return ''
    return val.replace(/^\[.*?\]:::/, '')
  }

  // Fetch slide responses in realtime
  useEffect(() => {
    const fetchResponses = async () => {
      if (!activeSlide) return
      const { data } = await supabase.from('responses').select('*').eq('slide_id', activeSlide.id)
      if (data) setResponses(data)
    }
    fetchResponses()

    const channel = supabase.channel(`responses:${activeSlide?.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'responses', filter: `slide_id=eq.${activeSlide?.id}` },
        (payload) => { setResponses((current) => [...current, payload.new]) }
      ).subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [activeSlide, supabase])

  // Fetch all presentation responses for accurate total participant calculation & export
  useEffect(() => {
    const fetchAllResponses = async () => {
      const { data } = await supabase.from('responses').select('*').eq('presentation_id', presentation.id)
      if (data) setAllResponses(data)
    }
    fetchAllResponses()

    const channel = supabase.channel(`all_responses:${presentation.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'responses', filter: `presentation_id=eq.${presentation.id}` },
        (payload) => { setAllResponses((current) => [...current, payload.new]) }
      ).subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [presentation.id, supabase])

  // Fetch participants table for attendance export & real-time notification
  const fetchParticipants = useCallback(async () => {
    try {
      const { data } = await supabase
        .from('participants')
        .select('*')
        .eq('presentation_id', presentation.id)
        .order('joined_at', { ascending: true })

      if (data) {
        setParticipants(data)

        // Check for newly joined participants to notify Admin
        data.forEach((p: Record<string, unknown>) => {
          const sid = (p.session_id || p.id) as string
          if (sid && !notifiedSessionsRef.current.has(sid)) {
            notifiedSessionsRef.current.add(sid)
            if (!isInitialLoadRef.current) {
              notifyNewParticipant(p.student_name as string, p.registration_no as string)
            }
          }
        })
        isInitialLoadRef.current = false
      }
      return data || []
    } catch {
      return []
    }
  }, [presentation.id, supabase])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchParticipants()
    }, 0)
    // Poll every 2 seconds to guarantee instant participant sync
    const interval = setInterval(() => {
      fetchParticipants()
    }, 2000)

    try {
      const channel = supabase.channel(`participants_all:${presentation.id}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'participants', filter: `presentation_id=eq.${presentation.id}` },
          (payload) => {
            fetchParticipants()
            if (payload.new) {
              const sid = (payload.new.session_id || payload.new.id) as string
              if (sid && !notifiedSessionsRef.current.has(sid)) {
                notifiedSessionsRef.current.add(sid)
                notifyNewParticipant(payload.new.student_name as string, payload.new.registration_no as string)
              }
            }
          }
        )
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'participants', filter: `presentation_id=eq.${presentation.id}` },
          () => { fetchParticipants() }
        ).subscribe()

      return () => {
        clearTimeout(timer)
        clearInterval(interval)
        supabase.removeChannel(channel)
      }
    } catch {
      return () => {
        clearTimeout(timer)
        clearInterval(interval)
      }
    }
  }, [fetchParticipants, presentation.id, supabase])

  const joinedStudentsCount = useMemo(() => {
    const uniqueSessions = new Set<string>()
    participants.forEach(p => { if (p.session_id) uniqueSessions.add(p.session_id as string) })
    return Math.max(uniqueSessions.size, participants.length)
  }, [participants])

  // Build unique student list for dropdown
  const uniqueStudents = useMemo(() => {
    const map = new Map<string, { name: string; regNo: string; date: string }>()
    participants.forEach(p => {
      const key = String(p.session_id || p.id || '')
      if (key) {
        map.set(key, {
          name: (p.student_name as string) || 'Anonymous',
          regNo: (p.registration_no as string) || '—',
          date: p.joined_at ? new Date(p.joined_at as string).toLocaleTimeString() : ''
        })
      }
    })
    allResponses.forEach(r => {
      const key = String(r.participant_session_id || '')
      if (key && !map.has(key)) {
        const match = typeof r.response_value === 'string' ? r.response_value.match(/^\[(.*?)\|(.*?)\]:::/) : null
        map.set(key, {
          name: match?.[2] && match[2] !== 'Student' ? match[2] : 'Student',
          regNo: match?.[1] && match[1] !== 'N/A' ? match[1] : '—',
          date: r.created_at ? new Date(r.created_at as string).toLocaleTimeString() : ''
        })
      }
    })
    return Array.from(map.values())
  }, [participants, allResponses])

  const handleNext = async () => {
    if (currentIndex < slides.length - 1) {
      const nextIndex = currentIndex + 1
      setCurrentIndex(nextIndex)
      await updateCurrentSlide(presentation.id, nextIndex)
    }
  }

  const handlePrev = async () => {
    if (currentIndex > 0) {
      const prevIndex = currentIndex - 1
      setCurrentIndex(prevIndex)
      await updateCurrentSlide(presentation.id, prevIndex)
    }
  }

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(console.error)
    } else {
      document.exitFullscreen?.()
    }
  }

  const handleDownload = () => {
    downloadPresentationJSON(presentation, slides)
    toast.success('Presentation exported successfully!')
  }

  const handleReset = async () => {
    setIsResetting(true)
    try {
      await resetPresentation(presentation.id)
      setCurrentIndex(0)
      setResponses([])
      setAllResponses([])
      setParticipants([])
      notifiedSessionsRef.current = new Set()
      isInitialLoadRef.current = true
      setTimerLeft(getSlideTimer(slides[0]))
      toast.success('Presentation reset! All responses and participants cleared.')
    } catch {
      toast.error('Failed to reset presentation')
    } finally {
      setIsResetting(false)
      setShowResetConfirm(false)
    }
  }

  const handleExportAttendance = async () => {
    const latestParticipants = await fetchParticipants()
    const { data: latestResponses } = await supabase.from('responses').select('*').eq('presentation_id', presentation.id)
    
    downloadAttendanceCSV(latestParticipants || participants, latestResponses || allResponses, presentation.title || 'Untitled Presentation')
    toast.success(`Attendance exported successfully!`)
  }

  // ---- Option Parser Helpers ----
  const parseOptionsArray = (options: unknown, defaultFallback: string[] = []): string[] => {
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
        // Ignore JSON parse error
      }
    }
    return defaultFallback
  }

  // ---- Multiple Choice Bar Stats Data ----
  const multipleChoiceData = useMemo(() => {
    if (!activeSlide || activeSlide.type !== 'multiple-choice') return []
    const items = parseOptionsArray(activeSlide.options, [])
    const counts: Record<string, number> = {}
    items.forEach((opt: string) => counts[opt] = 0)

    responses.forEach(r => {
      const cleanVal = getCleanValue(r.response_value)
      if (counts[cleanVal] !== undefined) counts[cleanVal]++
    })

    const totalVotes = responses.length
    const maxVotes = Math.max(...Object.values(counts), 0)

    return items.map((opt: string) => {
      const count = counts[opt] || 0
      const percentage = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
      const isTop = count > 0 && count === maxVotes
      return { name: opt, count, percentage, isTop }
    })
  }, [activeSlide, responses])

  // ---- Word Cloud Data ----
  const wordCloudData = useMemo(() => {
    if (!activeSlide || activeSlide.type !== 'word-cloud') return []
    const counts: Record<string, number> = {}
    responses.forEach(r => {
      const cleanVal = getCleanValue(r.response_value)
      cleanVal.split(',').map((w: string) => w.trim().toLowerCase()).filter(Boolean).forEach((w: string) => { counts[w] = (counts[w] || 0) + 1 })
    })
    return Object.entries(counts).map(([text, value]) => ({ text, value })).sort((a, b) => b.value - a.value).slice(0, 30)
  }, [activeSlide, responses])

  // ---- Ranking Aggregation ----
  const rankingData = useMemo(() => {
    if (!activeSlide || activeSlide.type !== 'ranking') return []
    const items = parseOptionsArray(activeSlide.options, [])
    if (items.length === 0) return []
    const scores: number[] = items.map(() => 0)
    let count = 0
    responses.forEach(r => {
      const cleanVal = getCleanValue(r.response_value)
      const indices = cleanVal.split(',').map(Number)
      if (indices.length === items.length) {
        count++
        indices.forEach((origIdx: number, rank: number) => {
          if (origIdx >= 0 && origIdx < items.length) scores[origIdx] += (items.length - rank)
        })
      }
    })
    return items.map((item: string, i: number) => ({ name: item, score: count > 0 ? Math.round((scores[i] / count) * 10) / 10 : 0 }))
      .sort((a: { score: number }, b: { score: number }) => b.score - a.score)
  }, [activeSlide, responses])

  if (!activeSlide) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-950 text-xl font-medium">
        No slides found.
      </div>
    )
  }

  // ---- Render Visualization ----
  const renderVisualization = () => {
    switch (activeSlide.type) {
      case 'multiple-choice':
        return (
          <div className="w-full max-w-3xl space-y-6">
            {multipleChoiceData.map((item: { name: string; count: number; percentage: number; isTop: boolean }, idx: number) => (
              <div key={idx} className="w-full space-y-2">
                {/* Meta Header Row */}
                <div className="flex items-center justify-between text-left px-1">
                  <span className="text-base md:text-lg font-bold text-slate-800 dark:text-slate-200">
                    {item.name}
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-xl md:text-2xl font-extrabold ${item.isTop ? 'text-[#0066cc] dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'}`}>
                      {item.percentage}%
                    </span>
                    <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                      {item.count} {item.count === 1 ? 'vote' : 'votes'}
                    </span>
                  </div>
                </div>

                {/* Smooth Pill Container with Stronger Outline & Light Fill */}
                <div className="w-full h-12 md:h-14 rounded-full bg-slate-100/90 dark:bg-slate-800/90 p-1 flex items-center overflow-hidden border-2 border-slate-300/80 dark:border-slate-700/80 shadow-inner">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${
                      item.isTop
                        ? 'bg-[#0066cc] dark:bg-blue-600 shadow-md shadow-blue-500/20'
                        : 'bg-slate-300/80 dark:bg-slate-700/80'
                    }`}
                    style={{ width: `${Math.max(item.percentage, item.count > 0 ? 3 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )

      case 'word-cloud':
        return (
          <div className="w-full h-full flex flex-wrap items-center justify-center gap-6 max-w-4xl content-center p-8">
            {wordCloudData.length === 0 ? (
              <div className="text-slate-400 text-2xl font-medium animate-pulse">Waiting for responses...</div>
            ) : (
              wordCloudData.map((word: { text: string; value: number }, i: number) => {
                const maxVal = wordCloudData[0].value
                const minVal = wordCloudData[wordCloudData.length - 1].value
                const scale = maxVal === minVal ? 1 : 0.5 + (word.value - minVal) / (maxVal - minVal)
                return (
                  <span key={i} className="font-bold transition-all duration-500 hover:scale-105" style={{ fontSize: `${Math.max(1.8, scale * 5.5)}rem`, color: COLORS[i % COLORS.length] }}>
                    {word.text}
                  </span>
                )
              })
            )}
          </div>
        )

      case 'open-ended':
        return (
          <div className="w-full max-w-3xl max-h-[55vh] overflow-y-auto pr-2 space-y-4">
            {responses.length === 0 ? (
              <div className="text-slate-400 text-2xl font-medium text-center mt-12 animate-pulse">Waiting for responses...</div>
            ) : (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              [...responses].reverse().map((r: any, i: number) => (
                <div key={r.id || i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl text-xl text-slate-800 dark:text-slate-200 shadow-sm">
                  {getCleanValue(r.response_value)}
                </div>
              ))
            )}
          </div>
        )

      case 'ranking':
        return (
          <div className="w-full max-w-3xl space-y-4">
            {rankingData.length === 0 ? (
              <div className="text-slate-400 text-2xl font-medium text-center mt-12 animate-pulse">Waiting for responses...</div>
            ) : (
              rankingData.map((item: { name: string; score: number }, i: number) => (
                <div key={i} className="flex items-center gap-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 rounded-3xl shadow-sm">
                  <span className="text-3xl font-black text-blue-600">{i + 1}</span>
                  <span className="text-xl font-bold text-slate-800 dark:text-slate-200 flex-1">{item.name}</span>
                  <span className="text-base text-slate-500 font-mono font-bold">{item.score} pts</span>
                </div>
              ))
            )}
          </div>
        )

      case 'scales': {
        const nums = responses.map(r => parseFloat(getCleanValue(r.response_value))).filter(n => !isNaN(n))
        const avg = nums.length > 0 ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1) : '-'
        const steps = activeSlide.options?.steps || 5
        const minLabel = activeSlide.options?.min_label || '1'
        const maxLabel = activeSlide.options?.max_label || String(steps)

        return (
          <div className="w-full max-w-3xl flex flex-col items-center gap-8 py-6">
            <div className="flex flex-col items-center gap-2">
              <div className="text-6xl md:text-7xl font-black text-[#0066ff] dark:text-blue-400">
                {avg}
              </div>
              <div className="text-sm md:text-base font-bold text-slate-500 uppercase tracking-widest">
                Average Rating ({responses.length} {responses.length === 1 ? 'response' : 'responses'})
              </div>
            </div>

            <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-3xl shadow-lg space-y-4">
              <div className="flex justify-between text-base md:text-lg font-bold text-slate-700 dark:text-slate-300 px-2">
                <span>{minLabel}</span>
                <span>{maxLabel}</span>
              </div>
              <div className="w-full h-14 rounded-full bg-slate-100 dark:bg-slate-800 p-1 flex items-center overflow-hidden border-2 border-slate-300/80 dark:border-slate-700/80 shadow-inner">
                <div
                  className="h-full rounded-full bg-[#0066ff] dark:bg-blue-600 transition-all duration-700 ease-out shadow-md shadow-blue-500/20"
                  style={{ width: `${nums.length > 0 ? Math.min(100, Math.max(8, (parseFloat(avg) / steps) * 100)) : 0}%` }}
                />
              </div>
            </div>
          </div>
        )
      }

      case 'guess-the-number': {
        const nums = responses.map(r => parseFloat(getCleanValue(r.response_value))).filter(n => !isNaN(n))
        const avg = nums.length > 0 ? Math.round(nums.reduce((a, b) => a + b, 0) / nums.length) : '-'
        const minVal = activeSlide.options?.min ?? 0
        const maxVal = activeSlide.options?.max ?? 100

        return (
          <div className="w-full max-w-3xl flex flex-col items-center gap-8 py-6">
            <div className="flex flex-col items-center gap-2">
              <div className="text-6xl md:text-7xl font-black text-[#0066ff] dark:text-blue-400">
                {avg}
              </div>
              <div className="text-sm md:text-base font-bold text-slate-500 uppercase tracking-widest">
                Average Guess ({responses.length} {responses.length === 1 ? 'guess' : 'guesses'})
              </div>
            </div>

            <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-3xl shadow-lg space-y-4 text-center">
              <p className="text-base text-slate-500 font-semibold">
                Range: <span className="font-bold text-slate-900 dark:text-white">{minVal}</span> to <span className="font-bold text-slate-900 dark:text-white">{maxVal}</span>
              </p>

              {activeSlide.options?.correct !== undefined && (
                <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-200/60 dark:border-emerald-800/60 shadow-xs">
                  <span>Correct Answer: {activeSlide.options.correct}</span>
                </div>
              )}
            </div>
          </div>
        )
      }

      case '100-points': {
        const categories = Array.isArray(activeSlide.options) ? activeSlide.options : []
        const totals = categories.map(() => 0)
        let count = 0
        responses.forEach(r => {
          const parts = getCleanValue(r.response_value).split(',').map(Number)
          if (parts.length === categories.length) {
            count++
            parts.forEach((val, i) => { totals[i] += (val || 0) })
          }
        })
        const items = categories.map((cat: string, i: number) => ({
          name: cat,
          avg: count > 0 ? Math.round(totals[i] / count) : 0
        }))

        return (
          <div className="w-full max-w-3xl space-y-6">
            {items.map((item: { name: string; avg: number }, idx: number) => (
              <div key={idx} className="w-full space-y-2">
                <div className="flex items-center justify-between text-left px-1">
                  <span className="text-base md:text-lg font-bold text-slate-800 dark:text-slate-200">
                    {item.name}
                  </span>
                  <span className="text-xl md:text-2xl font-extrabold text-[#0066ff] dark:text-blue-400">
                    {item.avg} pts
                  </span>
                </div>
                <div className="w-full h-12 md:h-14 rounded-full bg-slate-100/90 dark:bg-slate-800/90 p-1 flex items-center overflow-hidden border-2 border-slate-300/80 dark:border-slate-700/80 shadow-inner">
                  <div
                    className="h-full rounded-full bg-[#0066ff] dark:bg-blue-600 transition-all duration-700 ease-out shadow-md shadow-blue-500/20"
                    style={{ width: `${Math.max(item.avg, item.avg > 0 ? 3 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )
      }

      case 'q-and-a':
        return (
          <div className="w-full max-w-3xl max-h-[55vh] overflow-y-auto pr-2 space-y-4">
            {responses.length === 0 ? (
              <div className="text-slate-400 text-2xl font-medium text-center mt-12 animate-pulse">Waiting for questions...</div>
            ) : (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              [...responses].reverse().map((r: any, i: number) => (
                <div key={r.id || i} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-3xl text-xl font-semibold text-slate-800 dark:text-slate-200 shadow-sm flex items-center justify-between">
                  <span>{getCleanValue(r.response_value)}</span>
                  <span className="text-xs px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-[#0066ff] dark:text-blue-400 font-extrabold border border-blue-200/60">Question</span>
                </div>
              ))
            )}
          </div>
        )

      case 'select-answer': {
        const opts = activeSlide.options || {}
        const choices = opts.choices || []
        const correctAnswer = opts.correct_choice || opts.correct_answer
        const counts: Record<string, number> = {}
        choices.forEach((c: string) => counts[c] = 0)
        responses.forEach(r => {
          const clean = getCleanValue(r.response_value)
          if (counts[clean] !== undefined) counts[clean]++
        })
        const total = responses.length

        return (
          <div className="w-full max-w-3xl space-y-4">
            {choices.map((choice: string, idx: number) => {
              const count = counts[choice] || 0
              const percentage = total > 0 ? Math.round((count / total) * 100) : 0
              const isCorrect = correctAnswer && choice === correctAnswer
              return (
                <div key={idx} className={`w-full p-5 rounded-3xl border-2 transition-all space-y-2 ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}>
                  <div className="flex items-center justify-between text-base md:text-lg font-bold">
                    <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                      {choice}
                      {isCorrect && <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500 text-white font-extrabold">Correct Answer</span>}
                    </span>
                    <span className="font-mono text-xl font-extrabold text-[#0066ff] dark:text-blue-400">{percentage}% ({count})</span>
                  </div>
                  <div className="w-full h-10 rounded-full bg-slate-100 dark:bg-slate-800 p-1 flex items-center overflow-hidden border border-slate-200 dark:border-slate-700">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${isCorrect ? 'bg-emerald-500' : 'bg-[#0066ff]'}`}
                      style={{ width: `${Math.max(percentage, count > 0 ? 3 : 0)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )
      }

      case 'type-answer': {
        const opts = activeSlide.options || {}
        const correctAnswer = opts.correct_answer || activeSlide.correct_answer
        return (
          <div className="w-full max-w-3xl space-y-6">
            <div className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-lg text-center space-y-4">
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Type Answer Submissions</h3>
              <p className="text-lg text-slate-600 dark:text-slate-300">
                {responses.length} {responses.length === 1 ? 'participant has' : 'participants have'} submitted their answers!
              </p>
              {correctAnswer && (
                <div className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 font-extrabold border border-emerald-200/60 dark:border-emerald-800/60">
                  <span>Correct Answer: {correctAnswer}</span>
                </div>
              )}
            </div>
            <div className="max-h-[40vh] overflow-y-auto space-y-3 pr-2">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {responses.map((r: any, idx: number) => {
                const clean = getCleanValue(r.response_value)
                const isMatch = correctAnswer && clean.toLowerCase().trim() === String(correctAnswer).toLowerCase().trim()
                return (
                  <div key={idx} className={`p-4 rounded-2xl border flex items-center justify-between text-base font-bold ${
                    isMatch
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                  }`}>
                    <span>{clean}</span>
                    {isMatch && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500 text-white font-extrabold">Correct</span>}
                  </div>
                )
              })}
            </div>
          </div>
        )
      }

      case '2x2-grid': {
        const opts = activeSlide.options || {}
        const pins = responses.map(r => {
          const clean = getCleanValue(r.response_value)
          const parts = clean.split(',').map(Number)
          return parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1]) ? { x: parts[0], y: parts[1] } : null
        }).filter(Boolean)

        return (
          <div className="w-full max-w-xl flex flex-col items-center gap-4">
            <div className="relative w-full aspect-square max-w-md border-2 border-slate-300 dark:border-slate-700 rounded-3xl bg-white dark:bg-slate-900 shadow-xl overflow-hidden">
              {/* Grid lines */}
              <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
                <div className="border-r border-b border-slate-200 dark:border-slate-800" />
                <div className="border-b border-slate-200 dark:border-slate-800" />
                <div className="border-r border-slate-200 dark:border-slate-800" />
                <div />
              </div>
              {/* Plot Pins */}
              {pins.map((pin: { x: number; y: number } | null, idx: number) => pin && (
                <div
                  key={idx}
                  className="absolute w-5 h-5 -translate-x-1/2 translate-y-1/2 bg-[#0066ff] border-2 border-white rounded-full shadow-lg z-10 transition-all"
                  style={{ left: `${pin.x * 100}%`, bottom: `${pin.y * 100}%` }}
                />
              ))}
            </div>
            {/* Axis labels */}
            <div className="flex justify-between w-full max-w-md text-xs md:text-sm font-bold text-slate-500">
              <span>{String(opts.x_left || 'Low X')}</span>
              <span>{String(opts.x_right || 'High X')}</span>
            </div>
            <div className="flex justify-between w-full max-w-md text-xs md:text-sm font-bold text-slate-500">
              <span>{String(opts.y_bottom || 'Low Y')}</span>
              <span>{String(opts.y_top || 'High Y')}</span>
            </div>
          </div>
        )
      }

      case 'pin-on-image': {
        const opts = (activeSlide.options as Record<string, unknown>) || {}
        const pins = responses.map(r => {
          const clean = getCleanValue(r.response_value as string)
          const parts = clean.split(',').map(Number)
          return parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1]) ? { x: parts[0], y: parts[1] } : null
        }).filter(Boolean)

        if (!opts.image_url) {
          return <div className="text-slate-400 text-xl font-medium">No image configured for this slide.</div>
        }

        return (
          <div className="w-full max-w-xl flex flex-col items-center gap-4">
            <div className="relative w-full max-w-md rounded-3xl overflow-hidden border-2 border-slate-300 dark:border-slate-700 shadow-xl bg-white dark:bg-slate-900">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={String(opts.image_url)} alt="Pin target" className="w-full h-auto object-cover" />
              {pins.map((pin: { x: number; y: number } | null, idx: number) => pin && (
                <div
                  key={idx}
                  className="absolute w-5 h-5 -translate-x-1/2 -translate-y-1/2 bg-red-500 border-2 border-white rounded-full shadow-lg z-10 animate-bounce"
                  style={{ left: `${pin.x * 100}%`, top: `${pin.y * 100}%` }}
                />
              ))}
            </div>
            <div className="text-sm font-bold text-slate-500">
              {pins.length} {pins.length === 1 ? 'pin placed' : 'pins placed'}
            </div>
          </div>
        )
      }

      case 'image': {
        const opts = activeSlide.options || {}
        return (
          <div className="w-full max-w-3xl flex flex-col items-center gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 md:p-8 rounded-3xl shadow-lg">
            {opts.image_url ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={String(opts.image_url)} alt="Slide content" className="max-w-full max-h-[50vh] rounded-2xl object-contain shadow-md" />
                {opts.caption && <p className="text-lg md:text-xl text-slate-600 dark:text-slate-300 font-semibold italic text-center">{opts.caption}</p>}
              </>
            ) : (
              <div className="text-slate-400 text-xl font-medium">No image uploaded</div>
            )}
          </div>
        )
      }

      case 'heading':
        return (
          <div className="w-full max-w-3xl text-center space-y-4 py-8">
            <h2 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tight">
              {activeSlide.question_text || 'Heading Slide'}
            </h2>
            {activeSlide.options?.subtitle && (
              <p className="text-xl md:text-2xl text-slate-500 dark:text-slate-400 font-medium">
                {activeSlide.options.subtitle}
              </p>
            )}
          </div>
        )

      case 'paragraph':
        return (
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 md:p-10 rounded-3xl shadow-lg">
            <p className="text-xl md:text-2xl text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
              {activeSlide.options?.text || activeSlide.question_text}
            </p>
          </div>
        )

      case 'bullets': {
        const items = Array.isArray(activeSlide.options) ? activeSlide.options : []
        return (
          <div className="w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 md:p-10 rounded-3xl shadow-lg space-y-4">
            {items.map((item: string, i: number) => (
              <div key={i} className="flex items-center gap-3 text-left">
                <span className="h-3 w-3 rounded-full bg-[#0066ff] dark:bg-blue-400 shrink-0" />
                <span className="text-xl md:text-2xl font-bold text-slate-800 dark:text-slate-200">{item}</span>
              </div>
            ))}
          </div>
        )
      }

      default:
        return (
          <div className="w-full max-w-2xl p-12 text-center text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-xl font-bold shadow-md">
            {activeSlide.question_text || 'Interactive Slide'}
          </div>
        )
    }
  }

  const slidesRemaining = Math.max(0, slides.length - 1 - currentIndex)
  const joinUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/join/${presentation.access_code}`
    : `https://mentigrid.vercel.app/join/${presentation.access_code}`

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-white transition-colors duration-300 relative">
      {/* Top Header Bar */}
      <header className="w-full px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap sm:flex-nowrap items-center justify-between border-b border-slate-200/70 dark:border-slate-800/70 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md sticky top-0 z-20 gap-2">
        {/* LEFT: MentiGrid + Participants Dropdown */}
        <div className="flex items-center gap-2 sm:gap-4">
          <button onClick={() => router.push('/dashboard')} className="font-extrabold text-lg sm:text-xl tracking-tight text-[#0066ff] dark:text-blue-400 hover:opacity-80 transition-opacity cursor-pointer">
            MentiGrid
          </button>

          {/* Participants Dropdown Toggle */}
          <div className="relative">
            <button
              onClick={() => setShowParticipantsList(!showParticipantsList)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-all"
            >
              <Users className="h-3.5 w-3.5" />
              <span>{joinedStudentsCount} Joined</span>
              <ChevronDown className={`h-3 w-3 transition-transform ${showParticipantsList ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Panel */}
            {showParticipantsList && (
              <div className="absolute top-full left-0 mt-2 w-80 max-h-72 overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl z-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2 px-1">
                  Participants ({uniqueStudents.length})
                </p>
                {uniqueStudents.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-4">No participants yet</p>
                ) : (
                  <div className="space-y-1">
                    {uniqueStudents.map((s, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                      >
                        <div className="h-8 w-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 text-xs font-bold flex-shrink-0">
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{s.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono">{s.regNo}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 flex-shrink-0">{s.date}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: Slide counter + tools */}
        <div className="flex items-center gap-3">
          {/* Countdown Timer Badge */}
          <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-mono font-bold border transition-all ${
            slideTimerSeconds === 0
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-800'
              : timerLeft > Math.floor(slideTimerSeconds / 2)
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
              : timerLeft > 5
              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-200 dark:border-red-800 animate-pulse'
          }`}>
            <Clock className="h-3.5 w-3.5" />
            <span>{slideTimerSeconds === 0 ? 'No Limit' : `${timerLeft}s`}</span>
          </div>

          {/* Slides Remaining Badge */}
          <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-full text-xs font-bold border border-slate-200/60 dark:border-slate-700">
            <span className="text-slate-500 dark:text-slate-400">Slide</span>
            <span className="text-blue-600 dark:text-blue-400 font-extrabold">{currentIndex + 1}/{slides.length}</span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-slate-500 dark:text-slate-400">{slidesRemaining} left</span>
          </div>

          <ThemeToggle />

          <Button variant="ghost" size="icon" onClick={handleExportAttendance} title="Export Attendance" className="rounded-full h-8 w-8">
            <ClipboardList className="h-4 w-4 text-slate-600 dark:text-slate-300" />
          </Button>

          <Button variant="ghost" size="icon" onClick={handleDownload} title="Download Presentation" className="rounded-full h-8 w-8">
            <Download className="h-4 w-4 text-slate-600 dark:text-slate-300" />
          </Button>

          <Button variant="ghost" size="icon" onClick={toggleFullscreen} title="Fullscreen" className="rounded-full h-8 w-8">
            <Maximize className="h-4 w-4 text-slate-600 dark:text-slate-300" />
          </Button>

          <Button variant="ghost" size="icon" onClick={() => setShowResetConfirm(true)} title="Reset Presentation" className="rounded-full h-8 w-8">
            <RotateCcw className="h-4 w-4 text-slate-600 dark:text-slate-300" />
          </Button>

          <Button variant="ghost" size="icon" onClick={() => router.push('/dashboard')} title="Exit" className="rounded-full h-8 w-8">
            <X className="h-4 w-4 text-slate-600 dark:text-slate-300" />
          </Button>
        </div>
      </header>

      {/* Click outside to close dropdown */}
      {showParticipantsList && (
        <div className="fixed inset-0 z-10" onClick={() => setShowParticipantsList(false)} />
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowResetConfirm(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-800 animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="h-12 w-12 rounded-2xl bg-red-100 dark:bg-red-950/50 flex items-center justify-center">
                <RotateCcw className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">Reset Presentation?</h3>
                <p className="text-sm text-slate-500">This cannot be undone</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
              This will <strong>delete all responses</strong> and <strong>remove all participants</strong> from this presentation, then restart from Slide 1. Students will need to rejoin.
            </p>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowResetConfirm(false)} className="flex-1 rounded-xl h-11 font-bold">
                Cancel
              </Button>
              <Button onClick={handleReset} disabled={isResetting} className="flex-1 rounded-xl h-11 font-bold bg-red-600 hover:bg-red-700 text-white">
                {isResetting ? <span className="flex items-center gap-2"><RotateCcw className="h-4 w-4 animate-spin" /> Resetting...</span> : 'Reset & Restart'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Slide Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-5xl mx-auto w-full my-auto text-center">
        {/* Status Pill Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-[11px] font-bold tracking-wider uppercase text-slate-600 dark:text-slate-300 mb-8">
          <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
          <span>LIVE VOTING ACTIVE</span>
        </div>

        {/* Large Question Title */}
        <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight mb-12 max-w-4xl">
          {activeSlide.question_text}
        </h1>

        {/* Visualization area */}
        <div className="w-full flex items-center justify-center mb-12">
          {renderVisualization()}
        </div>

        {/* Bottom Participant Count */}
        <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 text-sm font-semibold mb-6 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setShowParticipantsList(!showParticipantsList)}>
          <Users className="h-4 w-4" />
          <span className="underline underline-offset-2">{joinedStudentsCount} {joinedStudentsCount === 1 ? 'Participant Joined' : 'Participants Joined'}</span>
        </div>
      </main>

      {/* Boxy Liquid Glass Access Code + Working QR Card on Right Middle of Screen */}
      <div className="fixed top-1/2 -translate-y-1/2 right-20 z-30 hidden lg:flex flex-col items-center gap-3.5 p-6 bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl rounded-[2.25rem] border border-white/80 dark:border-slate-800 shadow-[0_20px_50px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-black/5 dark:ring-white/10 animate-in fade-in slide-in-from-right-8 duration-500 w-64 text-center">
        {/* Header */}
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <QrCode className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <span>Scan to Join</span>
        </div>

        {/* Working QR Code */}
        <div className="p-3 bg-white rounded-2xl shadow-inner border border-slate-200/60 dark:border-slate-800">
          <QRCodeSVG
            value={joinUrl}
            size={145}
            level="H"
            includeMargin={false}
          />
        </div>

        {/* Big Boxy Access Code Button */}
        <div
          onClick={() => {
            navigator.clipboard.writeText(presentation.access_code)
            toast.success(`Access Code ${presentation.access_code} copied!`)
          }}
          title="Click to copy access code"
          className="w-full bg-slate-100/90 dark:bg-slate-800/90 rounded-2xl py-3 px-3 border border-slate-200/80 dark:border-slate-700/80 cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-800 transition-all group text-center"
        >
          <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-widest block mb-0.5">
            Access Code
          </span>
          <span className="font-mono text-3xl font-black tracking-widest text-[#0066ff] dark:text-blue-400 group-hover:scale-105 transition-transform inline-block">
            {presentation.access_code}
          </span>
          <div className="flex items-center justify-center gap-1 mt-1 text-[10px] text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors font-medium">
            <Copy className="h-3 w-3" />
            <span>Click to copy</span>
          </div>
        </div>
      </div>

      {/* Navigation Controls with Subtle Glass Hover State & Elevation */}
      <div className="fixed top-1/2 -translate-y-1/2 left-2 sm:left-6 z-30">
        <Button
          variant="outline"
          size="icon"
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="h-10 w-10 sm:h-14 sm:w-14 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/90 text-slate-800 dark:text-slate-100 shadow-[0_10px_25px_rgba(0,0,0,0.12)] dark:shadow-[0_10px_25px_rgba(0,0,0,0.5)] hover:scale-110 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-500 dark:hover:text-white hover:border-blue-600 transition-all duration-300 disabled:opacity-30 disabled:hover:scale-100 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
        </Button>
      </div>
      <div className="fixed top-1/2 -translate-y-1/2 right-2 sm:right-6 z-30">
        <Button
          variant="outline"
          size="icon"
          onClick={handleNext}
          disabled={currentIndex === slides.length - 1}
          className="h-10 w-10 sm:h-14 sm:w-14 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-slate-700/90 text-slate-800 dark:text-slate-100 shadow-[0_10px_25px_rgba(0,0,0,0.12)] dark:shadow-[0_10px_25px_rgba(0,0,0,0.5)] hover:scale-110 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-500 dark:hover:text-white hover:border-blue-600 transition-all duration-300 disabled:opacity-30 disabled:hover:scale-100 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 cursor-pointer"
        >
          <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
        </Button>
      </div>

      {/* Footer */}
      <footer className="w-full px-8 py-4 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500 border-t border-slate-100 dark:border-slate-900">
        <div>© 2026 MentiGrid. All rights reserved.</div>
        <div className="flex items-center gap-6 font-semibold tracking-wider uppercase">
          <a href="#" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">PRIVACY</a>
          <a href="#" className="hover:text-slate-600 dark:hover:text-slate-300 transition-colors">TERMS</a>
        </div>
      </footer>
    </div>
  )
}
