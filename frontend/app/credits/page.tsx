'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import api from '@/lib/api'
import toast from 'react-hot-toast'

export default function CreditsPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [transactions, setTransactions] = useState<any[]>([])
  const [purchaseAmount, setPurchaseAmount] = useState(10)
  const router = useRouter()

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }
    setUser(user)

    try {
      const profileRes = await api.get(`/api/users/${user.id}`)
      setProfile(profileRes.data)

      const transactionsRes = await api.get('/api/transactions')
      setTransactions(transactionsRes.data)
    } catch (error: any) {
      toast.error('Failed to load data')
    }
  }

  const handlePurchase = async () => {
    try {
      await api.post('/api/credits/buy', { amount: purchaseAmount })
      toast.success(`Successfully purchased ${purchaseAmount} credits!`)
      loadData()
    } catch (error: any) {
      toast.error('Failed to purchase credits')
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
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Credits</h1>

        {/* Current Balance */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="text-center">
            <p className="text-sm font-medium text-gray-600 mb-2">Current Balance</p>
            <p className="text-5xl font-bold text-primary-600">{profile.credits || 0}</p>
            <p className="text-sm text-gray-500 mt-2">Credits</p>
          </div>
        </div>

        {/* Purchase Credits */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Purchase Credits</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount
              </label>
              <div className="flex gap-2">
                {[10, 25, 50, 100].map((amount) => (
                  <button
                    key={amount}
                    onClick={() => setPurchaseAmount(amount)}
                    className={`px-4 py-2 rounded-md border ${
                      purchaseAmount === amount
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    {amount}
                  </button>
                ))}
                <input
                  type="number"
                  value={purchaseAmount}
                  onChange={(e) => setPurchaseAmount(parseInt(e.target.value) || 0)}
                  min="1"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-primary-500"
                  placeholder="Custom amount"
                />
              </div>
            </div>
            <div className="mb-4 p-4 bg-gray-50 rounded-md">
              <p className="text-sm text-gray-700">
                <span className="font-semibold">Cost:</span> ${purchaseAmount * 9} (${9} per credit)
              </p>
            </div>
            <button
              onClick={handlePurchase}
              className="w-full bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
            >
              Purchase {purchaseAmount} Credits for ${purchaseAmount * 9} (Simulated Payment)
            </button>
            <p className="text-xs text-gray-500 text-center mt-2">
              Note: This is a simulated payment. In production, integrate with a payment provider.
            </p>
          </div>
        </div>

        {/* Transaction History */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Transaction History</h2>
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
                        {new Date(tx.timestamp).toLocaleDateString()}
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

