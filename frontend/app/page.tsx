'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import api from '@/lib/api'
import { format } from 'date-fns'

export default function Home() {
  const [user, setUser] = useState<any>(null)
  const [recentSessions, setRecentSessions] = useState<any[]>([])
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [availableSessions, setAvailableSessions] = useState<any[]>([])
  const [highlyRated, setHighlyRated] = useState<any[]>([])
  const router = useRouter()

  useEffect(() => {
    checkUser()
  }, [])

  useEffect(() => {
    if (user) {
      loadHomeData()
    } else {
      loadPublicData()
    }
  }, [user])

  async function checkUser() {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      setUser(user)
    }
  }

  async function loadHomeData() {
    try {
      const token = localStorage.getItem('access_token')
      if (!token) return

      const [recentRes, suggestionsRes, availableRes, highlyRatedRes] = await Promise.all([
        api.get('/api/home/recent-sessions').catch(() => ({ data: [] })),
        api.get('/api/home/suggestions').catch(() => ({ data: [] })),
        api.get('/api/home/available-sessions').catch(() => ({ data: [] })),
        api.get('/api/home/highly-rated').catch(() => ({ data: [] }))
      ])

      setRecentSessions(recentRes.data || [])
      setSuggestions(suggestionsRes.data || [])
      setAvailableSessions(availableRes.data || [])
      setHighlyRated(highlyRatedRes.data || [])
    } catch (error) {
      console.error('Failed to load home data:', error)
    }
  }

  async function loadPublicData() {
    try {
      const [availableRes, highlyRatedRes] = await Promise.all([
        api.get('/api/home/available-sessions').catch(() => ({ data: [] })),
        api.get('/api/home/highly-rated').catch(() => ({ data: [] }))
      ])

      setAvailableSessions(availableRes.data || [])
      setHighlyRated(highlyRatedRes.data || [])
    } catch (error) {
      console.error('Failed to load public data:', error)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Navigation */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="flex items-center space-x-3">
                <img src="/logo.png" alt="XSkill" className="h-10 w-10" style={{ width: '52px', height: '52px' }} />
                <span className="text-2xl font-bold text-primary-600">XSkill</span>
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/profile"
                    className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition"
                  >
                    Profile
                  </Link>
                  <button
                    onClick={async () => {
                      await supabase.auth.signOut()
                      localStorage.removeItem('access_token')
                      router.push('/')
                      router.refresh()
                    }}
                    className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700 transition"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition"
                  >
                    Login
                  </Link>
                  <Link
                    href="/signup"
                    className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700 transition"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center">
          <h1 className="text-5xl font-extrabold text-gray-900 sm:text-6xl">
            Learn and Teach Skills
            <span className="text-primary-600"> Together</span>
          </h1>
          <div className="flex justify-center mb-6">
            <img src="/logo.png" alt="XSkill" className="h-32 w-32" style={{ width: '166px', height: '166px' }} />
          </div>
          <p className="mt-6 text-xl text-gray-600 max-w-3xl mx-auto">
            XSkill connects people who want to learn with those who want to teach.
            Earn credits by teaching, spend them to learn. Build your reputation with Xscore.
          </p>
          <div className="mt-10 flex justify-center space-x-4">
            {!user && (
              <>
                <Link
                  href="/signup"
                  className="bg-primary-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-primary-700 transition"
                >
                  Get Started
                </Link>
                <Link
                  href="/login"
                  className="bg-white text-primary-600 px-8 py-3 rounded-lg text-lg font-semibold border-2 border-primary-600 hover:bg-primary-50 transition"
                >
                  Sign In
                </Link>
              </>
            )}
            {user && (
              <Link
                href="/dashboard"
                className="bg-primary-600 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-primary-700 transition"
              >
                Go to Dashboard
              </Link>
            )}
          </div>
        </div>

        {/* Features */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-4xl mb-4">🎓</div>
            <h3 className="text-black text-xl font-semibold mb-2">Learn Skills</h3>
            <p className="text-gray-600">
              Find teachers for skills you want to learn. Schedule sessions and grow your knowledge.
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-4xl mb-4">💼</div>
            <h3 className="text-black text-xl font-semibold mb-2">Teach & Earn</h3>
            <p className="text-gray-600">
              Share your expertise and earn credits. Your experience level determines your earning rate.
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="text-4xl mb-4">⭐</div>
            <h3 className="text-black text-xl font-semibold mb-2">Build Reputation</h3>
            <p className="text-gray-600">
              Build your Xscore (exchange score) through ratings, consistency, and engagement. Stand out in the community.
            </p>
          </div>
        </div>

        {/* Recently Opted Sessions */}
        {user && recentSessions.length > 0 && (
          <div className="mt-20">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Recently Opted Sessions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recentSessions.map((session: any) => (
                <div key={session.id} className="bg-white rounded-lg shadow p-4">
                  <h3 className="font-semibold text-lg mb-2">{session.skill}</h3>
                  <p className="text-sm text-gray-600 mb-2">
                    {session.teacher_id === user.id ? 'Teaching' : 'Learning'} with {session.teacher?.name || session.learner?.name}
                  </p>
                  {session.scheduled_at && (
                    <p className="text-xs text-gray-500">
                      {format(new Date(session.scheduled_at), 'MMM d, yyyy h:mm a')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Suggestions for New Courses */}
        {user && suggestions.length > 0 && (
          <div className="mt-20">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Suggestions for You</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {suggestions.map((teacher: any) => (
                <div key={teacher.id} className="bg-white rounded-lg shadow p-4">
                  {teacher.profile_pic && (
                    <img src={teacher.profile_pic} alt={teacher.name} className="h-16 w-16 rounded-full object-cover mb-2" />
                  )}
                  <h3 className="font-semibold text-lg">{teacher.name}</h3>
                  <p className="text-sm text-gray-600 mb-2">Xscore: {teacher.xscore?.toFixed(1) || '0.0'}</p>
                  {teacher.skills_to_teach && teacher.skills_to_teach.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {teacher.skills_to_teach.slice(0, 2).map((skill: any, idx: number) => (
                        <span key={idx} className="text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded">
                          {skill.skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Available Sessions */}
        {availableSessions.length > 0 && (
          <div className="mt-20">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Available Sessions</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {availableSessions.map((session: any) => (
                <div key={session.id} className="bg-white rounded-lg shadow p-4">
                  <h3 className="font-semibold text-lg mb-2">{session.skill}</h3>
                  {session.teacher?.profile_pic && (
                    <img src={session.teacher.profile_pic} alt={session.teacher.name} className="h-12 w-12 rounded-full object-cover mb-2" />
                  )}
                  <p className="text-sm text-gray-600 mb-2">Teacher: {session.teacher?.name}</p>
                  <p className="text-xs text-gray-500">Xscore: {session.teacher?.xscore?.toFixed(1) || '0.0'}</p>
                  {session.scheduled_at && (
                    <p className="text-xs text-gray-500 mt-2">
                      {format(new Date(session.scheduled_at), 'MMM d, yyyy h:mm a')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Highly Rated Sessions */}
        {highlyRated.length > 0 && (
          <div className="mt-20">
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Highly Rated Teachers</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {highlyRated.map((teacher: any) => (
                <div key={teacher.id} className="bg-white rounded-lg shadow p-4">
                  {teacher.profile_pic && (
                    <img src={teacher.profile_pic} alt={teacher.name} className="h-20 w-20 rounded-full object-cover mb-2 mx-auto" />
                  )}
                  <h3 className="font-semibold text-lg text-center">{teacher.name}</h3>
                  <p className="text-center text-sm text-gray-600 mb-2">Xscore: {teacher.xscore?.toFixed(1) || '0.0'}</p>
                  {teacher.skills_to_teach && teacher.skills_to_teach.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2 justify-center">
                      {teacher.skills_to_teach.slice(0, 3).map((skill: any, idx: number) => (
                        <span key={idx} className="text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded">
                          {skill.skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

