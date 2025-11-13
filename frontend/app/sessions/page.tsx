'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function SessionsPage() {
  const [user, setUser] = useState<any>(null)
  const [sessions, setSessions] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  useEffect(() => {
    loadSessions()
  }, [])

  async function loadSessions() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }
    setUser(user)

    setLoading(true)
    try {
      const res = await api.get('/api/sessions')
      setSessions(res.data)
    } catch (error: any) {
      toast.error('Failed to load sessions')
    } finally {
      setLoading(false)
    }
  }

  const completeSession = async (sessionId: string) => {
    try {
      await api.patch(`/api/sessions/${sessionId}`, { status: 'completed' })
      toast.success('Session marked as completed!')
      loadSessions()
    } catch (error: any) {
      toast.error('Failed to complete session')
    }
  }

  const rateSession = async (sessionId: string, rating: number) => {
    try {
      await api.patch(`/api/sessions/${sessionId}`, { rating })
      toast.success('Rating submitted!')
      loadSessions()
    } catch (error: any) {
      toast.error('Failed to submit rating')
    }
  }

  const cancelSession = async (sessionId: string) => {
    if (!confirm('Are you sure you want to cancel this session?')) return

    try {
      await api.patch(`/api/sessions/${sessionId}`, { status: 'canceled' })
      toast.success('Session canceled')
      loadSessions()
    } catch (error: any) {
      toast.error('Failed to cancel session')
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link href="/" className="text-2xl font-bold text-primary-600">
                SwapSkill
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/dashboard" className="text-gray-700 hover:text-primary-600">
                Dashboard
              </Link>
              <Link href="/profile" className="text-gray-700 hover:text-primary-600">
                Profile
              </Link>
              <button
                onClick={async () => {
                  await supabase.auth.signOut()
                  router.push('/')
                }}
                className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Sessions</h1>

        {sessions.length > 0 ? (
          <div className="space-y-4">
            {sessions.map((session) => {
              const isTeacher = session.teacher_id === user?.id
              const otherUser = isTeacher ? session.learner : session.teacher

              return (
                <div key={session.id} className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-4">
                        <h3 className="text-xl font-semibold">{session.skill}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          session.status === 'completed' ? 'bg-green-100 text-green-800' :
                          session.status === 'canceled' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {session.status}
                        </span>
                      </div>

                      <div className="space-y-2 text-sm text-gray-600">
                        <p>
                          <span className="font-medium">Role:</span> {isTeacher ? 'Teacher' : 'Learner'}
                        </p>
                        <p>
                          <span className="font-medium">{isTeacher ? 'Learner' : 'Teacher'}:</span> {otherUser?.name || 'Unknown'}
                        </p>
                        {session.scheduled_at && (
                          <p>
                            <span className="font-medium">Scheduled:</span>{' '}
                            {format(new Date(session.scheduled_at), 'MMM d, yyyy h:mm a')}
                          </p>
                        )}
                        {session.completed_at && (
                          <p>
                            <span className="font-medium">Completed:</span>{' '}
                            {format(new Date(session.completed_at), 'MMM d, yyyy h:mm a')}
                          </p>
                        )}
                        <p>
                          <span className="font-medium">Credits:</span> {session.credits_exchanged}
                        </p>
                        {session.rating && (
                          <p>
                            <span className="font-medium">Rating:</span>{' '}
                            <span className="text-yellow-500">{'⭐'.repeat(session.rating)}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      {session.status === 'scheduled' && (
                        <>
                          {isTeacher && (
                            <button
                              onClick={() => completeSession(session.id)}
                              className="bg-green-600 text-white px-4 py-2 rounded-md text-sm hover:bg-green-700"
                            >
                              Mark Complete
                            </button>
                          )}
                          <button
                            onClick={() => cancelSession(session.id)}
                            className="bg-red-600 text-white px-4 py-2 rounded-md text-sm hover:bg-red-700"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {session.status === 'completed' && !session.rating && !isTeacher && (
                        <div className="space-y-2">
                          <p className="text-xs text-gray-600">Rate this session:</p>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((rating) => (
                              <button
                                key={rating}
                                onClick={() => rateSession(session.id, rating)}
                                className="text-2xl hover:scale-110 transition"
                              >
                                ⭐
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500 mb-4">No sessions yet.</p>
            <Link
              href="/search"
              className="text-primary-600 hover:text-primary-700 font-medium"
            >
              Find a teacher to schedule a session →
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

