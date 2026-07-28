'use client'

import { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Loader2, User, Check, ExternalLink, Camera } from 'lucide-react'
import { useTheme } from 'next-themes'

const emptySubscribe = () => () => {}

function useHydrated() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
}

export default function SettingsPage() {
  const [userId, setUserId] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [bio, setBio] = useState('')
  const [email, setEmail] = useState('')
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [saving, setSaving] = useState(false)
  const mounted = useHydrated()
  
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { theme, setTheme } = useTheme()

  useEffect(() => {
    const supabase = createClient()
    const loadUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserId(user.id)
        setEmail(user.email || '')
        const meta = user.user_metadata || {}
        setFirstName(meta.first_name || meta.full_name?.split(' ')[0] || '')
        setLastName(meta.last_name || meta.full_name?.split(' ').slice(1).join(' ') || '')
        setBio(meta.bio || '')
        setAvatarUrl(meta.avatar_url || null)

        // Try loading from public.profiles table if present
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single()
          
          if (profile) {
            if (profile.first_name) setFirstName(profile.first_name)
            if (profile.last_name) setLastName(profile.last_name)
            if (profile.bio) setBio(profile.bio)
            if (profile.avatar_url) {
              setAvatarUrl(profile.avatar_url)
            }
          }
        } catch {
          // Table might not be queried or created yet, meta is primary fallback
        }
      }
    }
    loadUser()
  }, [])

  // Handle Avatar Image File Selection
  const handleAvatarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // 1. Validate File Size (Max 800KB = 800 * 1024 bytes)
    const MAX_SIZE = 800 * 1024
    if (file.size > MAX_SIZE) {
      toast.error('File size exceeds maximum allowed 800KB')
      return
    }

    // 2. Validate File Type
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
      toast.error('Only JPG, PNG, GIF or WebP images are allowed')
      return
    }

    setUploadingAvatar(true)
    const currentAvatar = avatarUrl
    try {
      const supabase = createClient()
      // Preview locally immediately
      const reader = new FileReader()
      reader.onload = (event) => {
        const base64Url = event.target?.result as string
        setAvatarUrl(base64Url)
      }
      reader.readAsDataURL(file)

      // Try uploading to Supabase Storage "avatars" bucket
      const fileExt = file.name.split('.').pop()
      const filePath = `${userId}/${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, file, { upsert: true })

      if (uploadError) {
        throw uploadError
      }

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath)

      if (publicUrlData?.publicUrl) {
        setAvatarUrl(publicUrlData.publicUrl)
      }
      toast.success('Avatar selected! Click "Save Changes" to apply.')
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Upload note'
      console.warn('Storage upload note:', msg)
      toast.error('Failed to upload avatar.')
      setAvatarUrl(currentAvatar) // Revert on failure
    } finally {
      setUploadingAvatar(false)
    }
  }

  // Handle Save Settings
  const handleSave = async () => {
    if (avatarUrl?.startsWith('data:image')) {
      toast.error('Cannot save a Base64 image. Please wait for upload to complete.')
      return
    }

    setSaving(true)
    try {
      const supabase = createClient()
      const fullName = `${firstName} ${lastName}`.trim()

      // Update Supabase Auth metadata
      const { error: authError } = await supabase.auth.updateUser({
        data: {
          first_name: firstName,
          last_name: lastName,
          full_name: fullName,
          avatar_url: avatarUrl,
          bio: bio,
        }
      })
      if (authError) throw authError

      // Upsert into public.profiles table so admins and others can view
      try {
        await supabase
          .from('profiles')
          .upsert({
            id: userId,
            first_name: firstName,
            last_name: lastName,
            full_name: fullName,
            email: email,
            avatar_url: avatarUrl,
            bio: bio,
            updated_at: new Date().toISOString(),
          }, { onConflict: 'id' })
      } catch (dbErr) {
        console.warn('Profiles table upsert warning:', dbErr)
      }

      toast.success('Profile and settings updated successfully!')
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to save settings'
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  const themeOptions = [
    { value: 'light', label: 'Light Mode', bg: 'bg-white', bar1: 'bg-slate-200', bar2: 'bg-slate-300' },
    { value: 'dark', label: 'Dark Mode', bg: 'bg-slate-900', bar1: 'bg-slate-700', bar2: 'bg-slate-600' },
    { value: 'system', label: 'System Sync', bg: 'bg-gradient-to-br from-white to-slate-800', bar1: 'bg-slate-400', bar2: 'bg-slate-500' },
  ]

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your MentiGrid preferences and profile details.
          </p>
        </div>
        {userId && (
          <Link href={`/profile/${userId}`} target="_blank" rel="noopener noreferrer">
            <Button variant="outline" className="rounded-full gap-2 text-xs font-bold border-slate-300 dark:border-slate-700">
              <ExternalLink className="h-3.5 w-3.5" />
              View Public Profile
            </Button>
          </Link>
        )}
      </div>

      {/* Account Information Section */}
      <section className="mb-10">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Account Information</h2>
        <div className="border-b border-slate-200 dark:border-slate-800 mb-6" />

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-100 dark:border-slate-800 shadow-sm space-y-6">
          {/* Avatar Upload */}
          <div className="flex items-center gap-5">
            <input
              type="file"
              ref={fileInputRef}
              accept="image/png, image/jpeg, image/gif, image/webp"
              className="hidden"
              onChange={handleAvatarFileSelect}
            />

            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              {avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={avatarUrl}
                  alt="Avatar preview"
                  className="h-16 w-16 rounded-full object-cover border-2 border-blue-500 shadow-md"
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-slate-400 border border-slate-300 dark:border-slate-700">
                  <User className="h-8 w-8" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera className="h-5 w-5 text-white" />
              </div>
            </div>

            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                className="rounded-full text-xs font-semibold hover:bg-blue-50 dark:hover:bg-slate-800"
              >
                {uploadingAvatar ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  'Change Avatar'
                )}
              </Button>
              <p className="text-[10px] text-slate-400 mt-1">JPG, GIF or PNG. Max size of 800K</p>
            </div>
          </div>

          {/* Name Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                First Name
              </Label>
              <Input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Alex"
                className="rounded-xl h-11 bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Last Name
              </Label>
              <Input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="Rivera"
                className="rounded-xl h-11 bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          {/* Bio Field */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Bio / About
            </Label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell others a bit about yourself..."
              rows={3}
              className="w-full rounded-xl p-3 text-sm bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
            />
          </div>

          {/* Email */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Email Address
            </Label>
            <Input
              value={email}
              disabled
              className="rounded-xl h-11 bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 text-slate-500 cursor-not-allowed"
            />
          </div>

          <div className="flex justify-end">
            <Button
              onClick={handleSave}
              disabled={saving || uploadingAvatar}
              className="rounded-full bg-[#0047ab] hover:bg-[#003888] text-white font-semibold px-6 text-sm shadow-md shadow-blue-500/15"
            >
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </div>
      </section>

      {/* Preferences Section */}
      <section className="mb-10">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Preferences</h2>
        <div className="border-b border-slate-200 dark:border-slate-800 mb-6" />

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 md:p-8 border border-slate-100 dark:border-slate-800 shadow-sm">
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200 mb-1">Interface Theme</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-5">Select or customize your UI theme.</p>

          {mounted && (
            <div className="grid grid-cols-3 gap-4">
              {themeOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setTheme(opt.value)}
                  className={`relative rounded-2xl border-2 p-1 transition-all ${
                    theme === opt.value
                      ? 'border-[#0047ab] dark:border-blue-500 shadow-md shadow-blue-500/10'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {/* Theme Preview Card */}
                  <div className={`${opt.bg} rounded-xl h-20 p-3 flex flex-col justify-end gap-1.5 border border-slate-100 dark:border-slate-800`}>
                    <div className={`h-2.5 w-full rounded-full ${opt.bar1}`} />
                    <div className={`h-2.5 w-3/4 rounded-full ${opt.bar2}`} />
                  </div>

                  {/* Checkmark */}
                  {theme === opt.value && (
                    <div className="absolute top-2 right-2 h-5 w-5 rounded-full bg-[#0047ab] flex items-center justify-center">
                      <Check className="h-3 w-3 text-white" />
                    </div>
                  )}

                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-2 text-center pb-1">
                    {opt.label}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
