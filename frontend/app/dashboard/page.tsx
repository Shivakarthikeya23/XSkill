'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [sessions, setSessions] = useState<any[]>([])
  const [transactions, setTransactions] = useState<any[]>([])
  const router = useRouter()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError || !user) {
        router.push('/login')
        return
      }

      setUser(user)

      // Load profile with retry
      try {
        const profileRes = await api.get(`/api/users/${user.id}`)
        setProfile(profileRes.data)
      } catch (profileError: any) {
        console.error('Profile load error:', profileError)
        toast.error('Failed to load profile. Please refresh the page.')
        return
      }

      // Load sessions
      try {
        const sessionsRes = await api.get('/api/sessions')
        setSessions(sessionsRes.data || [])
      } catch (sessionsError: any) {
        console.error('Sessions load error:', sessionsError)
        setSessions([])
      }

      // Load transactions
      try {
        const transactionsRes = await api.get('/api/transactions')
        setTransactions((transactionsRes.data || []).slice(0, 5))
      } catch (transactionsError: any) {
        console.error('Transactions load error:', transactionsError)
        setTransactions([])
      }
    } catch (error: any) {
      console.error('Load data error:', error)
      toast.error('Failed to load data. Please try again.')
    }
  }

  if (!user || !profile) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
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
              <Link href="/profile" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition">
                Profile
              </Link>
              <Link href="/search" className="text-gray-700 hover:text-primary-600 px-3 py-2 rounded-md text-sm font-medium transition">
                Find Teachers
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
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Credits</p>
                <p className="text-3xl font-bold text-gray-900">{profile.credits || 0}</p>
              </div>
              <div className="text-4xl">💰</div>
            </div>
            <Link href="/credits" className="text-primary-600 text-sm hover:underline mt-4 inline-block">
              Buy more credits →
            </Link>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Xscore</p>
                <p className="text-3xl font-bold text-gray-900">{profile.xscore?.toFixed(1) || '0.0'}</p>
              </div>
              <div className="text-4xl">⭐</div>
            </div>
            <p className="text-xs text-gray-500 mt-2">Your exchange score</p>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Sessions</p>
                <p className="text-3xl font-bold text-gray-900">
                  {sessions.filter(s => s.status === 'scheduled').length}
                </p>
              </div>
              <div className="text-4xl">📅</div>
            </div>
            <Link href="/sessions" className="text-primary-600 text-sm hover:underline mt-4 inline-block">
              View all sessions →
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Skills Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Your Skills</h2>
            
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Skills to Teach</h3>
              {profile.skills_to_teach && profile.skills_to_teach.length > 0 ? (
                <div className="space-y-2">
                  {profile.skills_to_teach.map((skill: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <span className="font-medium">{skill.skill}</span>
                      <span className="text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded">
                        {skill.experience_level}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No skills added yet</p>
              )}
            </div>

            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Skills to Learn</h3>
              {profile.skills_to_learn && profile.skills_to_learn.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {profile.skills_to_learn.map((skill: string, idx: number) => (
                    <span key={idx} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No skills added yet</p>
              )}
            </div>

            <Link
              href="/profile"
              className="mt-4 inline-block text-primary-600 text-sm hover:underline"
            >
              Edit skills →
            </Link>
          </div>

          {/* Recent Sessions */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Recent Sessions</h2>
            {sessions.length > 0 ? (
              <div className="space-y-4">
                {sessions.slice(0, 5).map((session: any) => (
                  <div key={session.id} className="border-b pb-4 last:border-0">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">
                          {session.teacher_id === user.id ? 'Teaching' : 'Learning'}: {session.skill}
                        </p>
                        <p className="text-sm text-gray-600">
                          {session.teacher_id === user.id 
                            ? `Learner: ${session.learner?.name || 'Unknown'}`
                            : `Teacher: ${session.teacher?.name || 'Unknown'}`
                          }
                        </p>
                        {session.scheduled_at && (
                          <p className="text-xs text-gray-500">
                            {format(new Date(session.scheduled_at), 'MMM d, yyyy h:mm a')}
                          </p>
                        )}
                      </div>
                      <span className={`px-2 py-1 rounded text-xs ${
                        session.status === 'completed' ? 'bg-green-100 text-green-800' :
                        session.status === 'canceled' ? 'bg-red-100 text-red-800' :
                        'bg-yellow-100 text-yellow-800'
                      }`}>
                        {session.status}
                      </span>
                    </div>
                    {session.status === 'completed' && session.rating && (
                      <div className="mt-2">
                        <span className="text-sm text-gray-600">Rating: </span>
                        <span className="text-yellow-500">{'⭐'.repeat(session.rating)}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No sessions yet</p>
            )}
            <Link
              href="/search"
              className="mt-4 inline-block text-primary-600 text-sm hover:underline"
            >
              Schedule a session →
            </Link>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
          {transactions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Credits</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {transactions.map((tx: any) => (
                    <tr key={tx.id}>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded text-xs ${
                          tx.type === 'earn' ? 'bg-green-100 text-green-800' :
                          tx.type === 'buy' ? 'bg-blue-100 text-blue-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {tx.type}
                        </span>
                      </td>
                      <td className={`px-4 py-3 whitespace-nowrap font-medium ${
                        tx.type === 'earn' || tx.type === 'buy' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {tx.type === 'earn' || tx.type === 'buy' ? '+' : '-'}{Math.abs(tx.credits)}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600">{tx.description || '-'}</td>
                      <td className="px-4 py-3 text-sm text-gray-500">
                        {format(new Date(tx.timestamp), 'MMM d, yyyy')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">No transactions yet</p>
          )}
        </div>
      </div>
    </div>
  )
}

