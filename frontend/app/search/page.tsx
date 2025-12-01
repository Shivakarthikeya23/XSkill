'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function SearchPage() {
  const [user, setUser] = useState<any>(null)
  const [teachers, setTeachers] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [searchSkill, setSearchSkill] = useState('')
  const [searchExperience, setSearchExperience] = useState('')
  const router = useRouter()

  useEffect(() => {
    checkUser()
  }, [])

  useEffect(() => {
    if (user) {
      loadTeachers()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  async function checkUser() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }
    setUser(user)
  }

  async function loadTeachers() {
    setLoading(true)
    try {
      const params: any = {}
      if (searchSkill) params.skill = searchSkill
      if (searchExperience) params.experience_level = searchExperience

      const res = await api.get('/api/users/search', { params })
      // Filter out current user
      const currentUserId = user?.id
      setTeachers(res.data.filter((t: any) => t.id !== currentUserId))
    } catch (error: any) {
      toast.error('Failed to load teachers')
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = () => {
    if (user) {
      loadTeachers()
    }
  }

  const scheduleSession = async (teacherId: string, skill: string) => {
    const scheduledAt = prompt('Enter date and time (YYYY-MM-DD HH:MM):')
    if (!scheduledAt) return

    try {
      const scheduledDate = new Date(scheduledAt)
      await api.post('/api/sessions', {
        teacher_id: teacherId,
        skill,
        scheduled_at: scheduledDate.toISOString(),
      })
      toast.success('Session scheduled!')
      router.push('/dashboard')
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to schedule session')
    }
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
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Find Teachers</h1>

        {/* Search Filters */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Skill</label>
              <input
                type="text"
                placeholder="e.g., Python, Cooking, Guitar"
                value={searchSkill}
                onChange={(e) => setSearchSkill(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Experience Level</label>
              <select
                value={searchExperience}
                onChange={(e) => setSearchExperience(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
              >
                <option value="">All Levels</option>
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Professional">Professional</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={handleSearch}
                className="w-full bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
              >
                Search
              </button>
            </div>
          </div>
        </div>

        {/* Teachers List */}
        {loading ? (
          <div className="text-center py-12">Loading...</div>
        ) : teachers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teachers.map((teacher) => (
              <div key={teacher.id} className="bg-white rounded-lg shadow p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-semibold">{teacher.name}</h3>
                    <p className="text-sm text-gray-600">{teacher.email}</p>
                  </div>
                  {teacher.profile_pic ? (
                    <img src={teacher.profile_pic} alt={teacher.name} className="h-12 w-12 rounded-full object-cover" />
                  ) : (
                    <div className="text-2xl">👤</div>
                  )}
                </div>

                {teacher.bio && (
                  <p className="text-gray-600 text-sm mb-4">{teacher.bio}</p>
                )}

                <div className="mb-4">
                  <p className="text-sm font-medium text-gray-700 mb-2">Skills to Teach:</p>
                  <div className="space-y-2">
                    {teacher.skills_to_teach && teacher.skills_to_teach.length > 0 ? (
                      teacher.skills_to_teach.map((skill: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <span className="font-medium text-sm">{skill.skill}</span>
                          <div className="flex items-center gap-2">
                            <span className="text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded">
                              {skill.experience_level}
                            </span>
                            <button
                              onClick={() => scheduleSession(teacher.id, skill.skill)}
                              className="text-xs bg-primary-600 text-white px-3 py-1 rounded hover:bg-primary-700"
                            >
                              Schedule
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-sm">No skills listed</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t">
                  <div>
                    <p className="text-xs text-gray-500">Xscore</p>
                    <p className="text-lg font-bold text-primary-600">
                      {teacher.xscore?.toFixed(1) || '0.0'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Credits</p>
                    <p className="text-lg font-bold text-gray-900">{teacher.credits || 0}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 bg-white rounded-lg shadow">
            <p className="text-gray-500">No teachers found. Try adjusting your search filters.</p>
          </div>
        )}
      </div>
    </div>
  )
}

