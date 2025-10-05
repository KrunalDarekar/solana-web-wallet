'use client'

import { generateMnemonic } from "bip39";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { generateKeypairFromMnemonic } from '@/lib/wallet'
import { useAuth } from '@/lib/auth-context'
import { WalletAPI } from '@/lib/wallet-api'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function NewWalletPage() {
  const [mnemonic, setMnemonic] = useState<string[]>([])
  const [savedRecoveryPhrase, setSavedRecoveryPhrase] = useState<boolean>(false)
  const [walletPassword, setWalletPassword] = useState<string>('')
  const [walletName, setWalletName] = useState<string>('')
  const [isCreating, setIsCreating] = useState<boolean>(false)
  const { user, token } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!user) {
      router.replace('/auth/login')
    }
  }, [user, router])

  const ensureMnemonic = () => {
    if (mnemonic.length === 0) {
      const m = generateMnemonic().split(' ')
      setMnemonic(m)
    }
  }

  const onCopy = async () => {
    ensureMnemonic()
    try {
      await navigator.clipboard.writeText(mnemonic.join(' '))
      toast.success('Recovery phrase copied')
    } catch {
      toast.error('Failed to copy')
    }
  }

  const handleNext = async () => {
    if (mnemonic.length === 0) {
      ensureMnemonic()
    }
    
    if (!walletPassword || walletPassword.length < 6) {
      toast.error('Please enter a password with at least 6 characters')
      return
    }
    
    setIsCreating(true)
    
    try {
      const keypair = generateKeypairFromMnemonic(mnemonic.join(' '))
      const walletAPI = new WalletAPI(token!)
      
      await walletAPI.createWallet({
        keypair: Array.from(keypair.secretKey),
        name: walletName || 'My Wallet',
        password: walletPassword,
        mnemonic: mnemonic.join(' ')
      })
      
      toast.success('Wallet created successfully!')
      router.push('/dashboard')
    } catch (error) {
      toast.error('Failed to create wallet')
      console.error('Wallet creation error:', error)
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="font-sans min-h-screen bg-black text-white flex flex-col">
      <header className="p-4">
        <Link href="/" className="inline-flex items-center gap-2 text-gray-400 hover:text-white">
          <ArrowLeft className="w-5 h-5" />
          Back
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-16 sm:p-20">
        <div className="w-full max-w-3xl mx-auto flex flex-col items-center gap-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl sm:text-4xl font-semibold">Secret Recovery Phrase</h1>
            <p className="text-gray-400">Save these words in a safe place.</p>
          </div>

          <div
            role="button"
            onClick={onCopy}
            onMouseEnter={ensureMnemonic}
            className="w-full rounded-xl border border-gray-800 bg-neutral-900/70 shadow-lg overflow-hidden"
          >
            <div className="p-6">
              <ol className="grid grid-cols-2 sm:grid-cols-3 gap-x-10 gap-y-4">
                {mnemonic.length > 0 ? (
                  mnemonic.map((word, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-gray-200">
                      <span className="w-6 shrink-0 text-gray-400">{idx + 1}</span>
                      <span className="font-medium">{word}</span>
                    </li>
                  ))
                ) : (
                  Array.from({ length: 12 }, (_, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-gray-500">
                      <span className="w-6 shrink-0 text-gray-600">{idx + 1}</span>
                      <span className="font-medium">••••••••</span>
                    </li>
                  ))
                )}
              </ol>
            </div>
            <div className="border-t border-gray-800">
              <p className="text-center text-xs text-gray-500 py-3">
                {mnemonic.length > 0 ? "Click anywhere on this card to copy" : "Hover to reveal the recovery phrase"}
              </p>
            </div>
          </div>

          <div className="space-y-4">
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
                placeholder="My Wallet"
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

            <label className="flex items-center gap-3 text-sm text-gray-300">
              <input
                type="checkbox"
                checked={savedRecoveryPhrase}
                onChange={(e) => setSavedRecoveryPhrase(e.target.checked)}
                className="h-4 w-4 rounded border-gray-700 bg-neutral-900 text-blue-500 focus:ring-0"
              />
              I saved my secret recovery phrase
            </label>
          </div>
        </div>
      </main>

      <footer className="sticky bottom-0 w-full border-t border-neutral-900 bg-black/80 backdrop-blur supports-[backdrop-filter]:bg-black/60">
        <div className="max-w-3xl mx-auto px-6 py-4 flex justify-center">
          <button
            disabled={!savedRecoveryPhrase || !walletPassword || isCreating}
            className={`w-64 rounded-md px-4 py-2 text-sm font-medium ${
              savedRecoveryPhrase && walletPassword && !isCreating
                ? 'bg-gray-200 text-black hover:bg-gray-300'
                : 'bg-neutral-800 text-gray-500 cursor-not-allowed'
            }`}
            onClick={handleNext}
          >
            {isCreating ? 'Creating Wallet...' : 'Create Wallet'}
          </button>
        </div>
      </footer>
    </div>
  )
}


