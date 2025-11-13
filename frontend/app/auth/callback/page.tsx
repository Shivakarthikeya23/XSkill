'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import api from '@/lib/api'
import toast from 'react-hot-toast'

export default function AuthCallback() {
  const router = useRouter()

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()
        
        if (error) {
          toast.error('Authentication failed')
          router.push('/login')
          return
        }

        if (data.session) {
          localStorage.setItem('access_token', data.session.access_token)
          
          // Ensure user profile exists (will be auto-created by backend if missing)
          try {
            await api.get(`/api/users/${data.session.user.id}`)
          } catch (profileError: any) {
            // Profile will be auto-created by backend, just log if there's an issue
            console.log('Profile check:', profileError.message)
          }
          
          toast.success('Successfully signed in!')
          router.push('/dashboard')
        } else {
          router.push('/login')
        }
      } catch (error: any) {
        toast.error('Authentication error')
        router.push('/login')
      }
    }

    handleAuthCallback()
  }, [router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Completing authentication...</p>
      </div>
    </div>
  )
}

