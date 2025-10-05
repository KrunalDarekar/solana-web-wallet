'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { generateKeypairFromPrivateKey } from '@/lib/wallet'
import { useAuth } from '@/lib/auth-context'
import { WalletAPI } from '@/lib/wallet-api'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useState, useEffect } from 'react'

export default function PrivateKeyImportPage() {
  const [privateKey, setPrivateKey] = useState('')
  const [walletPassword, setWalletPassword] = useState<string>('')
  const [walletName, setWalletName] = useState<string>('')
  const [isImporting, setIsImporting] = useState<boolean>(false)
  const { user, token } = useAuth()
  const router = useRouter()
  
  useEffect(() => {
    if (!user) {
      router.replace('/auth/login')
    }
  }, [user, router])

  const handleImport = async () => {
    if (!privateKey.trim()) {
      toast.error('Please enter a private key')
      return
    }

    if (!walletPassword || walletPassword.length < 6) {
      toast.error('Please enter a password with at least 6 characters')
      return
    }

    setIsImporting(true)

    try {
      const keypair = generateKeypairFromPrivateKey(privateKey)
      const walletAPI = new WalletAPI(token!)
      
      await walletAPI.createWallet({
        keypair: Array.from(keypair.secretKey),
        name: walletName || 'Imported Wallet',
        password: walletPassword
      })
      
      toast.success('Wallet imported successfully!')
      router.push('/dashboard')
    } catch (error) {
      toast.error('Invalid private key or import failed')
      console.error('Import error:', error)
    } finally {
      setIsImporting(false)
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

          <div className="w-full max-w-md space-y-4">
            <div>
              <label htmlFor="walletName" className="block text-sm font-medium text-gray-300 mb-2">
                Wallet Name (Optional)
              </label>
              <input
                id="walletName"
                type="text"
                value={walletName}
                onChange={(e) => setWalletName(e.target.value)}
                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Imported Wallet"
              />
            </div>

            <div>
              <label htmlFor="walletPassword" className="block text-sm font-medium text-gray-300 mb-2">
                Wallet Password
              </label>
              <input
                id="walletPassword"
                type="password"
                value={walletPassword}
                onChange={(e) => setWalletPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter a password to protect your wallet"
                required
              />
              <p className="text-xs text-gray-500 mt-1">This password will be used to encrypt your private key</p>
            </div>
          </div>

          <button 
            onClick={handleImport}
            disabled={!walletPassword || isImporting}
            className={`w-64 rounded-md px-4 py-2 text-sm font-medium ${
              walletPassword && !isImporting
                ? 'bg-gray-200 text-black hover:bg-gray-300'
                : 'bg-neutral-800 text-gray-500 cursor-not-allowed'
            }`}
          >
            {isImporting ? 'Importing...' : 'Import'}
          </button>
        </div>
      </main>
    </div>
  )
}


