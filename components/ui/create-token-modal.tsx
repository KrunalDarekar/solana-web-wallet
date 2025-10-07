'use client';

import { useState } from 'react'
import { X } from 'lucide-react'

interface Props {
  isOpen: boolean
  onClose: () => void
  onCreate: (data: { name: string; symbol: string; description?: string; decimals: number; totalSupply: string; image?: File; password: string }) => Promise<void>
}

export default function CreateTokenModal({ isOpen, onClose, onCreate }: Props) {
  const [name, setName] = useState('')
  const [symbol, setSymbol] = useState('')
  const [description, setDescription] = useState('')
  const [decimals, setDecimals] = useState(6)
  const [totalSupply, setTotalSupply] = useState('1000000')
  const [image, setImage] = useState<File | undefined>(undefined)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  if (!isOpen) return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !symbol.trim() || !totalSupply.trim() || !password.trim()) return
    setLoading(true)
    try {
      await onCreate({ name, symbol, description: description || undefined, decimals, totalSupply, image, password })
      onClose()
      setName(''); setSymbol(''); setDescription(''); setDecimals(6); setTotalSupply('1000000'); setImage(undefined); setPassword('')
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Create Token</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-full"><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Name</label>
            <input className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded" value={name} onChange={(e)=>setName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Symbol</label>
            <input className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded" value={symbol} onChange={(e)=>setSymbol(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Description (optional)</label>
            <textarea className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded" value={description} onChange={(e)=>setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Decimals</label>
              <input type="number" min={0} max={9} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded" value={decimals} onChange={(e)=>setDecimals(Number(e.target.value))} required />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">Total Supply</label>
              <input type="number" min={1} className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded" value={totalSupply} onChange={(e)=>setTotalSupply(e.target.value)} required />
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Image (optional)</label>
            <input type="file" accept="image/*" onChange={(e)=>setImage(e.target.files?.[0])} />
          </div>
          <div>
            <label className="block text-sm text-gray-300 mb-1">Wallet Password</label>
            <input type="password" className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded" value={password} onChange={(e)=>setPassword(e.target.value)} required />
          </div>
          <button type="submit" disabled={loading || !name || !symbol || !totalSupply || !password} className={`w-full py-3 rounded ${loading ? 'bg-gray-700 text-gray-400' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>{loading ? 'Creating...' : 'Create Token'}</button>
        </form>
      </div>
    </div>
  )
}
