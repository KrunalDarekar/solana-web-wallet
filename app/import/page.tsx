'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'

export default function ImportPage() {
  const { user } = useAuth()
  const router = useRouter()
  
  useEffect(() => {
    if (!user) {
      router.replace('/auth/login')
    }
  }, [user, router])
  return (
    <div className="font-sans min-h-screen bg-black text-white flex flex-col">
      <header className="p-4">
        <Link href="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
          Back
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-16 sm:p-20">
        <div className="w-full max-w-xl mx-auto text-center space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-semibold">Import Solana wallet</h1>
            <p className="text-gray-400">Choose a method</p>
          </div>

          <div className="space-y-3 text-left">
            <Link href="/import/recovery" className="flex items-center justify-between rounded-xl bg-neutral-900/70 border border-neutral-800 px-4 py-3 hover:bg-neutral-800">
              <span>Recovery phrase</span>
              <span>›</span>
            </Link>
            <Link href="/import/private-key" className="flex items-center justify-between rounded-xl bg-neutral-900/70 border border-neutral-800 px-4 py-3 hover:bg-neutral-800">
              <span>Private key</span>
              <span>›</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}


