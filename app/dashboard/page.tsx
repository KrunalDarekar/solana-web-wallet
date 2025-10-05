'use client'

import { useEffect, useMemo, useState, useCallback } from 'react'
import { Connection, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from '@solana/web3.js'
import { toast } from 'sonner'
import { Copy, RefreshCw, ArrowDown, ArrowUp, RotateCw, ChevronDown, Clock, X } from 'lucide-react'
import Link from 'next/link'
import QRCode from 'react-qr-code'
import { SOLANA_RPC_URL } from '@/lib/config'
import { getStoredKeypair } from '@/lib/wallet'
import { Drawer } from '@/components/ui/drawer'
import TokensSection from '@/components/dashboard/tokens'
import ReceiveDrawer from '@/components/dashboard/tokens/receive'
import SendDrawer from '@/components/dashboard/tokens/send'
import ActivitySection from '@/components/dashboard/activity'

export default function DashboardPage() {
  const [publicKey, setPublicKey] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)
  const [balance, setBalance] = useState<number | null>(null)
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null)
  const [canRefresh, setCanRefresh] = useState(true)
  const [activeTab, setActiveTab] = useState('tokens')
  const [showReceiveDrawer, setShowReceiveDrawer] = useState(false)
  const [showSendDrawer, setShowSendDrawer] = useState(false)
  const [drawerDirection, setDrawerDirection] = useState<'bottom' | 'right'>('bottom')
  const [recipient, setRecipient] = useState<string>('')
  const [amountSol, setAmountSol] = useState<string>('')
  const [isSending, setIsSending] = useState<boolean>(false)
  const connection = useMemo(() => new Connection(SOLANA_RPC_URL, 'confirmed'), [])

  const fetchBalance = useCallback(async (pubkey: PublicKey) => {
    try {
      const lamports = await connection.getBalance(pubkey)
      setBalance(lamports / LAMPORTS_PER_SOL)
      setLastRefreshed(new Date())
    } catch (error) {
      console.error('Failed to fetch balance:', error)
      toast.error('Failed to fetch balance')
      setBalance(0)
    }
  }, [connection])

  const refreshBalance = useCallback(() => {
    if (!canRefresh) return
    
    const keypair = getStoredKeypair()
    if (!keypair) return
    
    fetchBalance(keypair.publicKey)
    
    // Disable refresh for 2 minutes
    setCanRefresh(false)
    setTimeout(() => setCanRefresh(true), 2 * 60 * 1000)
  }, [fetchBalance, canRefresh])

  useEffect(() => {
    const keypair = getStoredKeypair()
    if (keypair) {
      try {
        setPublicKey(keypair.publicKey.toBase58())
        fetchBalance(keypair.publicKey)
      } catch (error) {
        console.error('Failed to load keypair:', error)
        toast.error('Failed to load wallet')
      }
    }
    setIsLoading(false)
  }, [connection, fetchBalance])

  // Responsive drawer direction: right on desktop, bottom on mobile/tablets
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const update = () => setDrawerDirection(media.matches ? 'right' : 'bottom')
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(publicKey)
      toast.success('Address copied to clipboard')
    } catch {
      toast.error('Failed to copy address')
    }
  }

  const logout = () => {
    localStorage.removeItem('solana-keypair')
    window.location.href = '/'
  }

  const handleReceive = () => {
    setShowReceiveDrawer(true)
  }

  const handleSend = () => {
    setShowSendDrawer(true)
  }

  const handleSwap = () => {
    toast.info('Swap functionality coming soon')
  }

  const sendSol = async () => {
    if (!publicKey) return
    let to: PublicKey
    try {
      to = new PublicKey(recipient)
    } catch {
      toast.error('Invalid recipient address')
      return
    }
    const amount = Number(amountSol)
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('Enter a valid amount')
      return
    }
    const keypair = getStoredKeypair()
    if (!keypair) {
      toast.error('Wallet not found')
      return
    }
    setIsSending(true)
    try {
      const ix = SystemProgram.transfer({ 
        fromPubkey: keypair.publicKey, 
        toPubkey: to, 
        lamports: Math.round(amount * LAMPORTS_PER_SOL) 
      })
      const tx = new Transaction().add(ix)
      const sig = await connection.sendTransaction(tx, [keypair])
      toast.success('Transaction sent')
      await connection.confirmTransaction(sig, 'confirmed')
      const newBalance = await connection.getBalance(keypair.publicKey)
      setBalance(newBalance / LAMPORTS_PER_SOL)
      setRecipient('')
      setAmountSol('')
      setShowSendDrawer(false)
    } catch (e) {
      console.error(e)
      toast.error('Failed to send')
    } finally {
      setIsSending(false)
    }
  }

  // Format time as hh:mm AM/PM
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  // Truncate address for display
  const truncateAddress = (address: string) => {
    if (!address) return ''
    return `${address.slice(0, 6)}...${address.slice(-4)}`
  }

  if (isLoading) {
    return (
      <div className="font-sans min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-4"></div>
          <p className="text-gray-400">Loading wallet...</p>
        </div>
      </div>
    )
  }

  if (!publicKey) {
    return (
      <div className="font-sans min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-semibold">No wallet found</h1>
          <p className="text-gray-400">Please create or import a wallet first</p>
          <Link href="/" className="inline-block bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md">
            Go to Home
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="font-sans min-h-screen bg-black text-white">
      {/* Wallet selector and copy button */}
      <div className="p-4 flex justify-center">
        <div className="flex items-center bg-gray-900 rounded-full px-3 py-2 max-w-full">
          <button className="flex items-center gap-2 text-sm mr-2">
            <span>Wallet 1</span>
            <ChevronDown className="w-4 h-4" />
          </button>
          <div className="mx-2 h-4 w-px bg-gray-700"></div>
          <div className="flex-1 truncate text-sm text-gray-400 mx-2">{truncateAddress(publicKey)}</div>
          <button onClick={copyAddress} className="p-1 text-gray-400 hover:text-white cursor-pointer">
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex justify-center px-4 py-2 mb-14">
        <div className="flex items-center gap-6 rounded-full p-1 bg-transparent">
          <button
            onClick={() => setActiveTab('tokens')}
            aria-pressed={activeTab === 'tokens'}
            className={`px-4 py-2 text-sm rounded-md font-medium transition-colors cursor-pointer ${
              activeTab === 'tokens'
                ? 'bg-gray-800 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-900'
            }`}
          >
            Tokens
          </button>
          <button
            onClick={() => setActiveTab('nfts')}
            aria-pressed={activeTab === 'nfts'}
            className={`px-4 py-2 text-sm rounded-md font-medium transition-colors cursor-pointer ${
              activeTab === 'nfts'
                ? 'bg-gray-800 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-900'
            }`}
          >
            NFTs
          </button>
          <button
            onClick={() => setActiveTab('activity')}
            aria-pressed={activeTab === 'activity'}
            className={`px-4 py-2 text-sm rounded-md font-medium transition-colors cursor-pointer ${
              activeTab === 'activity'
                ? 'bg-gray-800 text-white'
                : 'text-gray-400 hover:text-white hover:bg-gray-900'
            }`}
          >
            Activity
          </button>
        </div>
      </div>

      {/* Content based on active tab */}
      <div className="p-4">
        {activeTab === 'tokens' && (
          <TokensSection
            balance={balance}
            canRefresh={canRefresh}
            lastRefreshed={lastRefreshed}
            onRefresh={refreshBalance}
            onReceive={handleReceive}
            onSend={handleSend}
            onSwap={handleSwap}
          />
        )}

        {activeTab === 'nfts' && (
          <div className="flex flex-col items-center justify-center h-64 text-gray-500">
            <p>No NFTs found</p>
          </div>
        )}

        {activeTab === 'activity' && (
          <ActivitySection publicKey={publicKey} connection={connection} />
        )}
      </div>

      {/* Receive Drawer */}
      <ReceiveDrawer
        open={showReceiveDrawer}
        onOpenChange={setShowReceiveDrawer}
        publicKey={publicKey}
        copyAddress={copyAddress}
        direction={drawerDirection}
      />

      {/* Send Drawer */}
      <SendDrawer
        open={showSendDrawer}
        onOpenChange={setShowSendDrawer}
        balance={balance}
        recipient={recipient}
        amountSol={amountSol}
        isSending={isSending}
        onRecipientChange={setRecipient}
        onAmountChange={setAmountSol}
        onSend={sendSol}
        direction={drawerDirection}
      />
    </div>
  )
}
