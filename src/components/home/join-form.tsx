'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowRight } from 'lucide-react'
import { toast } from 'sonner'

export function JoinForm() {
  const [code, setCode] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!code || code.length !== 6) {
      toast.error('Please enter a valid 6-digit code')
      return
    }
    
    setIsLoading(true)
    // We navigate directly to the join page, which will verify the code validity
    router.push(`/join/${code}`)
  }

  // Format code to look like: 123 456
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').substring(0, 6)
    setCode(value)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="relative">
        <Input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          placeholder="123456"
          className="h-16 text-center text-3xl font-bold tracking-[0.5em] bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 rounded-2xl focus-visible:ring-indigo-500 pr-4"
          value={code}
          onChange={handleChange}
          maxLength={6}
          disabled={isLoading}
        />
      </div>
      <Button 
        type="submit" 
        size="lg" 
        className="h-14 rounded-full bg-[#0047ab] hover:bg-[#003888] text-white text-lg font-semibold w-full shadow-lg shadow-blue-500/15 transition-all hover:scale-[1.01]"
        disabled={isLoading || code.length !== 6}
      >
        {isLoading ? 'Joining...' : 'Join Presentation'}
        {!isLoading && <ArrowRight className="ml-2 h-5 w-5" />}
      </Button>
    </form>
  )
}
