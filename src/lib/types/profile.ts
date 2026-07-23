export interface UserProfile {
  id: string
  first_name: string | null
  last_name: string | null
  full_name: string | null
  email: string | null
  avatar_url: string | null
  bio: string | null
  role: string | null
  created_at?: string
  updated_at?: string
}
