'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { generateKeypairFromPrivateKey, storeKeypair, hasStoredKeypair } from '@/lib/wallet'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useState } from 'react'

export default function PrivateKeyImportPage() {
  const [privateKey, setPrivateKey] = useState('')
  const router = useRouter()
  
  if (typeof window !== 'undefined' && hasStoredKeypair()) {
    router.replace('/dashboard')
  }

  const handleImport = () => {
    if (!privateKey.trim()) {
      toast.error('Please enter a private key')
      return
    }

    try {
      const keypair = generateKeypairFromPrivateKey(privateKey)
      storeKeypair(keypair)
      toast.success('Wallet imported successfully!')
      router.push('/dashboard')
    } catch (error) {
      toast.error('Invalid private key')
      console.error('Import error:', error)
    }
  }

  return (
    <div className="font-sans min-h-screen bg-black text-white flex flex-col">
      <header className="p-4">
        <Link href="/import" className="inline-flex items-center gap-2 text-gray-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
          Back
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-16 sm:p-20">
        <div className="w-full max-w-3xl mx-auto flex flex-col items-center gap-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl sm:text-4xl font-semibold">Enter Private Key</h1>
            <p className="text-gray-400">Import your wallet by entering your private key</p>
          </div>

          <textarea
            value={privateKey}
            onChange={(e) => setPrivateKey(e.target.value)}
            placeholder="Enter private key"
            className="w-full h-40 rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-3 outline-none focus:border-blue-500"
          />

          <button 
            onClick={handleImport}
            className="w-64 rounded-md px-4 py-2 text-sm font-medium bg-gray-200 text-black hover:bg-gray-300"
          >
            Import
          </button>
        </div>
      </main>
    </div>
  )
}


