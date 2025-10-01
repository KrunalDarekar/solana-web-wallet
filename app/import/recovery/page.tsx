'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { generateKeypairFromMnemonic, storeKeypair, hasStoredKeypair } from '@/lib/wallet'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export default function RecoveryImportPage() {
  const [words, setWords] = useState<string[]>(Array(12).fill(''))
  const inputsRef = useRef<Array<HTMLInputElement | null>>([])
  const router = useRouter()
  
  useEffect(() => {
    if (hasStoredKeypair()) {
      router.replace('/dashboard')
    }
  }, [router])

  const setWordAt = (index: number, value: string) => {
    setWords(prev => {
      const next = [...prev]
      next[index] = value
      return next
    })
  }

  const onInputChange = (index: number, value: string) => {
    // If user pasted many words into a field
    if (value.includes(' ')) {
      const tokens = value.trim().split(/\s+/)
      const next = [...words]
      let i = index
      for (const t of tokens) {
        if (i >= 12) break
        next[i] = t
        i += 1
      }
      setWords(next)
      // Focus the next empty field
      const nextIndex = Math.min(i, 11)
      queueMicrotask(() => inputsRef.current[nextIndex]?.focus())
      return
    }

    setWordAt(index, value)
  }

  const onKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === ' ' && words[index].length > 0) {
      e.preventDefault()
      inputsRef.current[Math.min(index + 1, 11)]?.focus()
    }
    if (e.key === 'Backspace' && words[index] === '' && index > 0) {
      inputsRef.current[index - 1]?.focus()
    }
  }

  const onPaste = (index: number, e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData.getData('text')
    if (!text) return
    e.preventDefault()
    const tokens = text.trim().split(/\s+/).slice(0, 12)
    const next = [...words]
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i]
      const at = index + i
      if (at > 11) break
      next[at] = t
    }
    setWords(next)
    const focusIndex = Math.min(index + tokens.length, 11)
    queueMicrotask(() => inputsRef.current[focusIndex]?.focus())
  }

  const handleImport = () => {
    const mnemonic = words.join(' ').trim()
    if (mnemonic.split(' ').length !== 12) {
      toast.error('Please enter all 12 words')
      return
    }

    try {
      const keypair = generateKeypairFromMnemonic(mnemonic)
      storeKeypair(keypair)
      toast.success('Wallet imported successfully!')
      router.push('/dashboard')
    } catch (error) {
      toast.error('Invalid recovery phrase')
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
            <h1 className="text-3xl sm:text-4xl font-semibold">Secret Recovery Phrase</h1>
            <p className="text-gray-400">Enter or paste your phrase</p>
          </div>

          <div className="w-full">
            <div className="flex gap-2 mb-4">
              <button className="rounded-lg bg-neutral-800 px-3 py-2 text-sm">Use 12 words</button>
              <button className="rounded-lg bg-blue-600 px-3 py-2 text-sm">Paste</button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {words.map((w, i) => (
                <div key={i} className="">
                  <input
                    ref={el => { inputsRef.current[i] = el }}
                    value={w}
                    onChange={(e) => onInputChange(i, e.target.value)}
                    onKeyDown={(e) => onKeyDown(i, e)}
                    onPaste={(e) => onPaste(i, e)}
                    placeholder={`${i + 1}`}
                    className="w-full rounded-xl border border-neutral-800 bg-neutral-900 px-4 py-3 outline-none focus:border-blue-500"
                  />
                </div>
              ))}
            </div>
          </div>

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


