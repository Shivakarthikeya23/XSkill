'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [transactions, setTransactions] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [editing, setEditing] = useState(false)
  const router = useRouter()

  const [formData, setFormData] = useState({
    name: '',
    age: '',
    bio: '',
    activity_type: 'learner',
    skills_to_teach: [] as any[],
    skills_to_learn: [] as string[],
  })

  const [newSkillToTeach, setNewSkillToTeach] = useState({ skill: '', experience_level: 'Beginner' })
  const [newSkillToLearn, setNewSkillToLearn] = useState('')

  useEffect(() => {
    loadProfile()
  }, [])

  async function loadProfile() {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser()
      if (userError || !user) {
        router.push('/login')
        return
      }

      setUser(user)

      try {
        const res = await api.get(`/api/users/${user.id}`)
        setProfile(res.data)
        setFormData({
          name: res.data.name || '',
          age: res.data.age || '',
          bio: res.data.bio || '',
          activity_type: res.data.activity_type || 'learner',
          skills_to_teach: res.data.skills_to_teach || [],
          skills_to_learn: res.data.skills_to_learn || [],
        })

        // Load transactions
        try {
          const transactionsRes = await api.get('/api/transactions')
          setTransactions(transactionsRes.data || [])
        } catch (txError) {
          console.error('Transactions load error:', txError)
          setTransactions([])
        }
      } catch (error: any) {
        console.error('Profile load error:', error)
        toast.error('Failed to load profile. Please refresh the page.')
      }
    } catch (error: any) {
      console.error('Auth check error:', error)
      router.push('/login')
    }
  }

  const handleUpdate = async () => {
    setLoading(true)
    try {
      await api.patch(`/api/users/${user.id}`, formData)
      toast.success('Profile updated!')
      setEditing(false)
      loadProfile()
    } catch (error: any) {
      toast.error('Failed to update profile')
    } finally {
      setLoading(false)
    }
  }

  const addSkillToTeach = () => {
    if (newSkillToTeach.skill.trim()) {
      setFormData({
        ...formData,
        skills_to_teach: [...formData.skills_to_teach, { ...newSkillToTeach }],
      })
      setNewSkillToTeach({ skill: '', experience_level: 'Beginner' })
    }
  }

  const removeSkillToTeach = (index: number) => {
    setFormData({
      ...formData,
      skills_to_teach: formData.skills_to_teach.filter((_, i) => i !== index),
    })
  }

  const addSkillToLearn = () => {
    if (newSkillToLearn.trim() && !formData.skills_to_learn.includes(newSkillToLearn.trim())) {
      setFormData({
        ...formData,
        skills_to_learn: [...formData.skills_to_learn, newSkillToLearn.trim()],
      })
      setNewSkillToLearn('')
    }
  }

  const removeSkillToLearn = (skill: string) => {
    setFormData({
      ...formData,
      skills_to_learn: formData.skills_to_learn.filter(s => s !== skill),
    })
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${user.id}-${Date.now()}.${fileExt}`
      const filePath = `certificates/${fileName}`

      const { data, error } = await supabase.storage
        .from('certificates')
        .upload(filePath, file)

      if (error) throw error

      const { data: { publicUrl } } = supabase.storage
        .from('certificates')
        .getPublicUrl(filePath)

      // Upload verification doc record
      await api.post(`/api/users/${user.id}/upload-verification-doc`, {
        skill: newSkillToTeach.skill || 'General',
        file_path: publicUrl,
      })

      toast.success('Certificate uploaded!')
    } catch (error: any) {
      toast.error('Failed to upload certificate')
    }
  }

  if (!user || !profile) {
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

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-3xl font-bold text-gray-900">Profile</h1>
            {!editing && (
              <button
                onClick={() => setEditing(true)}
                className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700"
              >
                Edit Profile
              </button>
            )}
          </div>

          {editing ? (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Age</label>
                <input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  min="1"
                  max="120"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Activity Type</label>
                <select
                  value={formData.activity_type}
                  onChange={(e) => setFormData({ ...formData, activity_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
                >
                  <option value="learner">Learner</option>
                  <option value="teacher">Teacher</option>
                  <option value="swapper">Swapper</option>
                </select>
                <p className="mt-1 text-xs text-gray-500">Swapper: Share skills and request to learn from others</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Bio</label>
                <textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Skills to Teach</label>
                <div className="space-y-2 mb-2">
                  {formData.skills_to_teach.map((skill, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">{skill.skill}</span>
                        <span className="ml-2 text-xs bg-primary-100 text-primary-800 px-2 py-1 rounded">
                          {skill.experience_level}
                        </span>
                      </div>
                      <button
                        onClick={() => removeSkillToTeach(idx)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Skill name"
                    value={newSkillToTeach.skill}
                    onChange={(e) => setNewSkillToTeach({ ...newSkillToTeach, skill: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
                  />
                  <select
                    value={newSkillToTeach.experience_level}
                    onChange={(e) => setNewSkillToTeach({ ...newSkillToTeach, experience_level: e.target.value })}
                    className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
                  >
                    <option>Beginner</option>
                    <option>Intermediate</option>
                    <option>Professional</option>
                  </select>
                  <button
                    onClick={addSkillToTeach}
                    className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Skills to Learn</label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {formData.skills_to_learn.map((skill, idx) => (
                    <span key={idx} className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm flex items-center gap-2">
                      {skill}
                      <button
                        onClick={() => removeSkillToLearn(skill)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Skill name"
                    value={newSkillToLearn}
                    onChange={(e) => setNewSkillToLearn(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addSkillToLearn()}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
                  />
                  <button
                    onClick={addSkillToLearn}
                    className="bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
                  >
                    Add
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Upload Certificate</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                />
              </div>

              <div className="flex gap-4">
                <button
                  onClick={handleUpdate}
                  disabled={loading}
                  className="bg-primary-600 text-white px-6 py-2 rounded-md hover:bg-primary-700 disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  onClick={() => {
                    setEditing(false)
                    loadProfile()
                  }}
                  className="bg-gray-200 text-gray-700 px-6 py-2 rounded-md hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-700">Name</h3>
                <p className="mt-1 text-lg">{profile.name}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700">Email</h3>
                <p className="mt-1 text-lg">{profile.email}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700">Age</h3>
                <p className="mt-1 text-lg">{profile.age || 'Not specified'}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700">Activity Type</h3>
                <p className="mt-1 text-lg capitalize">{profile.activity_type || 'learner'}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700">Certification Status</h3>
                <p className="mt-1 text-lg">
                  {profile.is_certified ? (
                    <span className="text-green-600 font-semibold">✓ Certified Teacher</span>
                  ) : (
                    <span className="text-gray-500">Not certified</span>
                  )}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700">Bio</h3>
                <p className="mt-1 text-gray-600">{profile.bio || 'No bio yet'}</p>
              </div>

              <div>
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
                  <p className="text-gray-500">No skills added yet</p>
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
                  <p className="text-gray-500">No skills added yet</p>
                )}
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700">Credits</h3>
                <p className="mt-1 text-2xl font-bold text-primary-600">{profile.credits || 0}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700">Xscore (Exchange Score)</h3>
                <p className="mt-1 text-2xl font-bold text-primary-600">{profile.xscore?.toFixed(1) || '0.0'}</p>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Credit History</h3>
                <div className="space-y-2">
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Credits Left:</span> {profile.credits || 0}
                  </p>
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Total Acquired:</span>{' '}
                    {transactions
                      .filter((t: any) => t.type === 'buy' || t.type === 'earn')
                      .reduce((sum: number, t: any) => sum + Math.abs(t.credits), 0)}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Recent Transactions</h3>
                {transactions.length > 0 ? (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {transactions.slice(0, 5).map((tx: any) => (
                      <div key={tx.id} className="flex items-center justify-between p-2 bg-gray-50 rounded text-sm">
                        <div>
                          <p className="font-medium">{tx.description || tx.type}</p>
                          <p className="text-xs text-gray-500">
                            {new Date(tx.timestamp).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={`font-semibold ${
                          tx.type === 'earn' || tx.type === 'buy' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {tx.type === 'earn' || tx.type === 'buy' ? '+' : '-'}{Math.abs(tx.credits)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">No transactions yet</p>
                )}
                <Link
                  href="/credits"
                  className="mt-2 inline-block text-primary-600 text-sm hover:underline"
                >
                  View all transactions →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

