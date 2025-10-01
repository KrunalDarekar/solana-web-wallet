'use client'

import Link from "next/link";
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { hasStoredKeypair } from '@/lib/wallet'

export default function Home() {
  const router = useRouter()
  const [loading, setLoading] = useState<boolean>(false)

  useEffect(() => {
    setLoading(true)
    if (hasStoredKeypair()) {
      router.replace('/dashboard')
    }
    setLoading(false)
  }, [router])
  return (loading ? <></> :  (
    <div className="font-sans min-h-screen bg-black text-white flex flex-col">
      <main className="flex-1 flex items-center justify-center p-16 sm:p-20">
        <div className="w-full max-w-xl mx-auto text-center space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-semibold">Welcome to Woollet</h1>
            <p className="text-gray-400">You'll use this wallet to send and receive crypto and NFTs</p>
          </div>

          <div className="space-y-3">
            <Link href="/new" className="block w-full rounded-md bg-gray-200 text-black px-4 py-3 font-medium hover:bg-gray-300">
              Create a new wallet
            </Link>
            <Link href="/import" className="block w-full rounded-md bg-neutral-800 text-gray-200 px-4 py-3 font-medium hover:bg-neutral-700">
              I already have a wallet
            </Link>
          </div>
        </div>
      </main>
    </div>
  ))
}
