'use client'

import Link from "next/link";
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'

export default function Home() {
  const router = useRouter()
  const [loading, setLoading] = useState<boolean>(false)
  const { user, loading: authLoading } = useAuth()

  useEffect(() => {
    setLoading(true)
    if (user) {
      router.replace('/dashboard')
    }
    setLoading(false)
  }, [router, user])

  if (authLoading || loading) {
    return (
      <div className="font-sans min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="font-sans min-h-screen bg-black text-white flex flex-col">
      <main className="flex-1 flex items-center justify-center p-16 sm:p-20">
        <div className="w-full max-w-xl mx-auto text-center space-y-8">
          <div className="space-y-2">
            <h1 className="text-3xl sm:text-4xl font-semibold">Welcome to Woollet</h1>
            <p className="text-gray-400">You&apos;ll use this wallet to send and receive crypto and NFTs</p>
          </div>

          <div className="space-y-3">
            <Link href="/auth/register" className="block w-full rounded-md bg-gray-200 text-black px-4 py-3 font-medium hover:bg-gray-300">
              Create a new account
            </Link>
            <Link href="/auth/login" className="block w-full rounded-md bg-neutral-800 text-gray-200 px-4 py-3 font-medium hover:bg-neutral-700">
              Sign in to existing account
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
