'use client';

import { useState } from 'react'
import { X } from 'lucide-react'

interface Props {
  isOpen: boolean
  onClose: () => void
  onImport: (mint: string) => Promise<void>
}

export default function ImportTokenModal({ isOpen, onClose, onImport }: Props) {
  const [mint, setMint] = useState('')
  const [loading, setLoading] = useState(false)
  if (!isOpen) return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mint.trim()) return
    setLoading(true)
    try { await onImport(mint.trim()); onClose(); setMint('') } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Import Token</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-800 rounded-full"><X className="w-5 h-5 text-gray-400" /></button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Mint Address</label>
            <input className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded" value={mint} onChange={(e)=>setMint(e.target.value)} placeholder="Token mint address" required />
          </div>
          <button type="submit" disabled={loading || !mint} className={`w-full py-3 rounded ${loading ? 'bg-gray-700 text-gray-400' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>{loading ? 'Importing...' : 'Import Token'}</button>
        </form>
      </div>
    </div>
  )
}
