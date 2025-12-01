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
  const [selectedSession, setSelectedSession] = useState<string | null>(null)
  const [messages, setMessages] = useState<Record<string, any[]>>({})
  const [reviews, setReviews] = useState<Record<string, any[]>>({})
  const [newMessage, setNewMessage] = useState<Record<string, string>>({})
  const [newReview, setNewReview] = useState<Record<string, { rating: number; text: string }>>({})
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
      
      // Load messages and reviews for all sessions
      for (const session of res.data) {
        try {
          const messagesRes = await api.get(`/api/sessions/${session.id}/messages`)
          setMessages(prev => ({ ...prev, [session.id]: messagesRes.data }))
        } catch (e) {
          setMessages(prev => ({ ...prev, [session.id]: [] }))
        }
        
        try {
          const reviewsRes = await api.get(`/api/sessions/${session.id}/reviews`)
          setReviews(prev => ({ ...prev, [session.id]: reviewsRes.data }))
        } catch (e) {
          setReviews(prev => ({ ...prev, [session.id]: [] }))
        }
      }
    } catch (error: any) {
      toast.error('Failed to load sessions')
    } finally {
      setLoading(false)
    }
  }

  const sendMessage = async (sessionId: string) => {
    if (!newMessage[sessionId]?.trim()) return
    
    try {
      await api.post('/api/messages', {
        session_id: sessionId,
        message_text: newMessage[sessionId]
      })
      setNewMessage(prev => ({ ...prev, [sessionId]: '' }))
      loadSessions()
    } catch (error: any) {
      toast.error('Failed to send message')
    }
  }

  const submitReview = async (sessionId: string, revieweeId: string) => {
    const review = newReview[sessionId]
    if (!review || !review.rating) return
    
    try {
      await api.post('/api/reviews', {
        session_id: sessionId,
        reviewee_id: revieweeId,
        rating: review.rating,
        review_text: review.text
      })
      setNewReview(prev => ({ ...prev, [sessionId]: { rating: 0, text: '' } }))
      toast.success('Review submitted!')
      loadSessions()
    } catch (error: any) {
      toast.error('Failed to submit review')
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
              <Link href="/" className="flex items-center space-x-3">
                <img src="/logo.png" alt="XSkill" className="h-10 w-10" style={{ width: '52px', height: '52px' }} />
                <span className="text-2xl font-bold text-primary-600">XSkill</span>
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
                  localStorage.removeItem('access_token')
                  router.push('/')
                  router.refresh()
                }}
                className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700 transition"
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

              const tutor = isTeacher ? session.learner : session.teacher
              const sessionMessages = messages[session.id] || []
              const sessionReviews = reviews[session.id] || []

              return (
                <div key={session.id} className="bg-white rounded-lg shadow p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-4 mb-4">
                        {!isTeacher && tutor?.profile_pic && (
                          <img src={tutor.profile_pic} alt={tutor.name} className="h-16 w-16 rounded-full object-cover" />
                        )}
                        {isTeacher && otherUser?.profile_pic && (
                          <img src={otherUser.profile_pic} alt={otherUser.name} className="h-16 w-16 rounded-full object-cover" />
                        )}
                        <div>
                          <h3 className="text-xl font-semibold">{session.skill}</h3>
                          {!isTeacher && tutor && (
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-sm text-gray-600">Tutor: {tutor.name}</span>
                              <span className="text-xs text-primary-600">Xscore: {tutor.xscore?.toFixed(1) || '0.0'}</span>
                            </div>
                          )}
                        </div>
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

                  {/* Chat Section */}
                  <div className="mt-4 border-t pt-4">
                    <button
                      onClick={() => setSelectedSession(selectedSession === session.id ? null : session.id)}
                      className="text-primary-600 hover:text-primary-700 text-sm font-medium"
                    >
                      {selectedSession === session.id ? 'Hide' : 'Show'} Chat & Reviews
                    </button>
                    
                    {selectedSession === session.id && (
                      <div className="mt-4 space-y-4">
                        {/* Chat Box */}
                        <div className="border rounded-lg p-4">
                          <h4 className="font-semibold mb-2">Chat</h4>
                          <div className="max-h-40 overflow-y-auto mb-2 space-y-2">
                            {sessionMessages.map((msg: any) => (
                              <div key={msg.id} className={`text-sm ${msg.sender_id === user?.id ? 'text-right' : 'text-left'}`}>
                                <p className="font-medium">{msg.sender?.name || 'Unknown'}</p>
                                <p className="text-gray-700">{msg.message_text}</p>
                                <p className="text-xs text-gray-500">{format(new Date(msg.created_at), 'MMM d, h:mm a')}</p>
                              </div>
                            ))}
                          </div>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={newMessage[session.id] || ''}
                              onChange={(e) => setNewMessage(prev => ({ ...prev, [session.id]: e.target.value }))}
                              onKeyPress={(e) => e.key === 'Enter' && sendMessage(session.id)}
                              placeholder="Type a message..."
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-md text-sm"
                            />
                            <button
                              onClick={() => sendMessage(session.id)}
                              className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm hover:bg-primary-700"
                            >
                              Send
                            </button>
                          </div>
                        </div>

                        {/* Reviews Section */}
                        <div className="border rounded-lg p-4">
                          <h4 className="font-semibold mb-2">Reviews & Ratings</h4>
                          <div className="space-y-3 mb-4">
                            {sessionReviews.map((review: any) => (
                              <div key={review.id} className="border-l-2 border-primary-200 pl-3">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-medium text-sm">{review.reviewer?.name || 'Anonymous'}</span>
                                  <span className="text-yellow-500">{'⭐'.repeat(review.rating)}</span>
                                </div>
                                {review.review_text && (
                                  <p className="text-sm text-gray-600">{review.review_text}</p>
                                )}
                              </div>
                            ))}
                          </div>
                          
                          {session.status === 'completed' && !isTeacher && (
                            <div className="border-t pt-3">
                              <p className="text-sm font-medium mb-2">Write a Review</p>
                              <div className="flex gap-1 mb-2">
                                {[1, 2, 3, 4, 5].map((rating) => (
                                  <button
                                    key={rating}
                                    onClick={() => setNewReview(prev => ({
                                      ...prev,
                                      [session.id]: { ...(prev[session.id] || { text: '' }), rating }
                                    }))}
                                    className={`text-2xl ${newReview[session.id]?.rating >= rating ? 'text-yellow-500' : 'text-gray-300'} hover:text-yellow-400`}
                                  >
                                    ⭐
                                  </button>
                                ))}
                              </div>
                              <textarea
                                value={newReview[session.id]?.text || ''}
                                onChange={(e) => setNewReview(prev => ({
                                  ...prev,
                                  [session.id]: { ...(prev[session.id] || { rating: 0 }), text: e.target.value }
                                }))}
                                placeholder="Write your review..."
                                rows={3}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm mb-2"
                              />
                              <button
                                onClick={() => submitReview(session.id, tutor?.id)}
                                className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm hover:bg-primary-700"
                              >
                                Submit Review
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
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

