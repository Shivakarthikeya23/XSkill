'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import toast from 'react-hot-toast'

export default function VerifyEmailPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [verifying, setVerifying] = useState(true)
  const [verified, setVerified] = useState(false)
  const token = searchParams.get('token')

  useEffect(() => {
    if (token) {
      verifyEmail(token)
    } else {
      setVerifying(false)
      toast.error('Invalid verification link')
    }
  }, [token])

  const verifyEmail = async (verificationToken: string) => {
    try {
      // Verify via backend API
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
      const response = await fetch(`${API_URL}/api/auth/verify-email?token=${encodeURIComponent(verificationToken)}`)
      
      if (response.ok) {
        const data = await response.json()
        setVerified(true)
        toast.success('Email verified successfully!')
        
        // Refresh session and get user
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          // Get session token
          const { data: sessionData } = await supabase.auth.getSession()
          if (sessionData.session) {
            localStorage.setItem('access_token', sessionData.session.access_token)
          }
        }
        
        setTimeout(() => {
          router.push('/dashboard')
        }, 2000)
      } else {
        const errorData = await response.json().catch(() => ({ detail: 'Verification failed' }))
        throw new Error(errorData.detail || 'Verification failed')
      }
    } catch (error: any) {
      console.error('Verification error:', error)
      setVerifying(false)
      toast.error(error.message || 'Failed to verify email. The link may have expired.')
    }
  }

  if (verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Verifying your email...</p>
        </div>
      </div>
    )
  }

  if (verified) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-lg text-center">
          <div className="text-green-500 text-6xl mb-4">✓</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Email Verified!</h2>
          <p className="text-gray-600 mb-6">Your email has been successfully verified. Redirecting to dashboard...</p>
          <Link
            href="/dashboard"
            className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 transition"
          >
            Go to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-lg text-center">
        <div className="text-red-500 text-6xl mb-4">✗</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Verification Failed</h2>
        <p className="text-gray-600 mb-6">The verification link is invalid or has expired.</p>
        <div className="space-y-4">
          <Link
            href="/login"
            className="block bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 transition"
          >
            Go to Login
          </Link>
          <Link
            href="/signup"
            className="block text-primary-600 hover:text-primary-700"
          >
            Sign up again
          </Link>
        </div>
      </div>
    </div>
  )
}

