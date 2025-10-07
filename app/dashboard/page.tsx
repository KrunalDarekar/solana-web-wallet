'use client'

import { useEffect, useMemo, useState, useCallback } from 'react'
import { Connection, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from '@solana/web3.js'
import { toast } from 'sonner'
import { Copy, RefreshCw, ArrowDown, ArrowUp, RotateCw, ChevronDown, Clock, X } from 'lucide-react'
import Link from 'next/link'
import QRCode from 'react-qr-code'
import { SOLANA_RPC_URL } from '@/lib/config'
import { useAuth } from '@/lib/auth-context'
import { WalletAPI, Wallet } from '@/lib/wallet-api'
import { Drawer } from '@/components/ui/drawer'
import PasswordModal from '@/components/ui/password-modal'
import SendModal from '@/components/ui/send-modal'
import ReceiveModal from '@/components/ui/receive-modal'
import TokensSection, { DiscoveredToken } from '@/components/dashboard/tokens'
import ReceiveDrawer from '@/components/dashboard/tokens/receive'
import SendDrawer from '@/components/dashboard/tokens/send'
import ActivitySection from '@/components/dashboard/activity'
import CreateTokenModal from '@/components/ui/create-token-modal'
import ImportTokenModal from '@/components/ui/import-token-modal'

type MyToken = { mint: string; symbol?: string; name?: string }

export default function DashboardPage() {
  const { user, token, logout } = useAuth()
  const [wallets, setWallets] = useState<Wallet[]>([])
  const [selectedWallet, setSelectedWallet] = useState<Wallet | null>(null)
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
  const [password, setPassword] = useState<string>('')
  const [isSending, setIsSending] = useState<boolean>(false)
  const [showPasswordModal, setShowPasswordModal] = useState<boolean>(false)
  const [pendingTransaction, setPendingTransaction] = useState<{ recipient: string; amount: number } | null>(null)
  const [walletAPI, setWalletAPI] = useState<WalletAPI | null>(null)
  const [showCreateToken, setShowCreateToken] = useState(false)
  const [showImportToken, setShowImportToken] = useState(false)
  const [discoveredToken, setDiscoveredToken] = useState<DiscoveredToken | null>(null)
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
    if (!canRefresh || !selectedWallet) return
    
    try {
      const pubkey = new PublicKey(selectedWallet.publicKey)
      fetchBalance(pubkey)
    } catch (error) {
      console.error('Failed to refresh balance:', error)
      toast.error('Failed to refresh balance')
    }
    
    // Disable refresh for 2 minutes
    setCanRefresh(false)
    setTimeout(() => setCanRefresh(true), 2 * 60 * 1000)
  }, [fetchBalance, canRefresh, selectedWallet])

  // Initialize wallet API and load wallets
  useEffect(() => {
    if (!token) {
      setIsLoading(false)
      return
    }

    const api = new WalletAPI(token)
    setWalletAPI(api)

    const loadWallets = async () => {
      try {
        const userWallets = await api.getWallets()
        setWallets(userWallets)
        
        if (userWallets.length > 0) {
          const activeWallet = userWallets.find(w => w.isActive) || userWallets[0]
          setSelectedWallet(activeWallet)
          setPublicKey(activeWallet.publicKey)
          
          try {
            const pubkey = new PublicKey(activeWallet.publicKey)
            await fetchBalance(pubkey)
          } catch (error) {
            console.error('Failed to load balance:', error)
            toast.error('Failed to load wallet balance')
          }
        }
      } catch (error) {
        console.error('Failed to load wallets:', error)
        toast.error('Failed to load wallets')
      } finally {
        setIsLoading(false)
      }
    }

    loadWallets()
  }, [token, fetchBalance])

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

  const handleLogout = () => {
    logout()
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
    if (!publicKey || !selectedWallet || !walletAPI) return
    
    // For large screens, use the modal (which handles everything)
    if (drawerDirection === 'right') {
      // This will be handled by the SendModal component
      return
    }
    
    // For small screens, validate and send directly from drawer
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
    
    if (!password.trim()) {
      toast.error('Please enter your wallet password')
      return
    }
    
    await executeTransaction(recipient, amount, password)
  }

  const executeTransaction = async (recipient: string, amount: number, password: string) => {
    if (!selectedWallet || !walletAPI) return
    
    setIsSending(true)
    
    try {
      const result = await walletAPI.sendTransaction(
        selectedWallet.id, 
        password, 
        recipient, 
        amount
      )
      
      toast.success('Transaction sent successfully!')
      setBalance(result.newBalance)
      setRecipient('')
      setAmountSol('')
      setPassword('')
      setShowSendDrawer(false)
    } catch (e: any) {
      console.error(e)
      const errorMessage = e.message || 'Failed to send transaction'
      toast.error(errorMessage)
    } finally {
      setIsSending(false)
    }
  }

  const ensureMinSol = (minLamports: number) => {
    if (balance === null) return false
    return balance * LAMPORTS_PER_SOL >= minLamports
  }

  const handleCreateTokenClick = () => {
    setShowCreateToken(true)
  }

  const handleImportTokenClick = () => {
    setShowImportToken(true)
  }

  const handleCreateToken = async (data: { name: string; symbol: string; description?: string; decimals: number; totalSupply: string; image?: File; password: string }) => {
    if (!walletAPI || !selectedWallet) return
    // Rough minimum: rent + fees buffer ~0.05 SOL
    if (!ensureMinSol(0.05 * LAMPORTS_PER_SOL)) {
      toast.error('Not enough SOL to create token (need at least ~0.05 SOL).')
      return
    }

    console.log("here", data.image)
    try {
      const res = await walletAPI.createToken({
        walletId: selectedWallet.id,
        password: data.password,
        name: data.name,
        symbol: data.symbol,
        description: data.description,
        decimals: data.decimals,
        totalSupply: data.totalSupply,
        image: data.image,
      })
      toast.success('Token created')
      setDiscoveredToken({ mint: res.mint, symbol: data.symbol, name: data.name })
      // Fetch token balance from RPC (ATA)
      const mint = new PublicKey(res.mint)
      const owner = new PublicKey(publicKey)
      const ata = await (await import('@solana/spl-token')).getAssociatedTokenAddress(mint, owner, false, (await import('@solana/spl-token')).TOKEN_2022_PROGRAM_ID)
      const bal = await connection.getTokenAccountBalance(ata)
      toast.info(`${data.symbol}: ${bal.value.uiAmount ?? 0}`)
      // Optionally trigger UI refresh or local token list update
    } catch (e: any) {
      toast.error(e.message || 'Failed to create token')
    }
  }

  const handleImportToken = async (mintStr: string) => {
    try {
      const mint = new PublicKey(mintStr)
      const owner = new PublicKey(publicKey)
      const { getAssociatedTokenAddress, TOKEN_2022_PROGRAM_ID } = await import('@solana/spl-token')
      const ata = await getAssociatedTokenAddress(mint, owner, false, TOKEN_2022_PROGRAM_ID)
      const info = await connection.getAccountInfo(ata)
      if (!info) {
        toast.error('No associated token account found for this mint.')
        return
      }
      setDiscoveredToken({ mint: mint.toBase58() })
      const bal = await connection.getTokenAccountBalance(ata)
      toast.success(`Imported token. Balance: ${bal.value.uiAmount ?? 0}`)
      // Optionally update a token list state here
    } catch (e: any) {
      toast.error('Invalid mint or failed to fetch balance')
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

  if (!user) {
    return (
      <div className="font-sans min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-semibold">Please sign in</h1>
          <p className="text-gray-400">You need to be signed in to access your wallet</p>
          <Link href="/auth/login" className="inline-block bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md">
            Sign In
          </Link>
        </div>
      </div>
    )
  }

  if (!publicKey || wallets.length === 0) {
    return (
      <div className="font-sans min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="text-2xl font-semibold">No wallet found</h1>
          <p className="text-gray-400">Please create or import a wallet first</p>
          <div className="space-x-4">
            <Link href="/new" className="inline-block bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md">
              Create Wallet
            </Link>
            <Link href="/import" className="inline-block bg-gray-600 hover:bg-gray-700 px-4 py-2 rounded-md">
              Import Wallet
            </Link>
          </div>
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
            onCreateToken={handleCreateTokenClick}
            onImportToken={handleImportTokenClick}
            connection={connection}
            owner={publicKey}
            discoveredToken={discoveredToken}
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

      {/* Receive UI - Modal for large screens, Drawer for small screens */}
      {drawerDirection === 'right' ? (
        <ReceiveModal
          isOpen={showReceiveDrawer}
          onClose={() => setShowReceiveDrawer(false)}
          publicKey={publicKey}
          copyAddress={copyAddress}
        />
      ) : (
        <ReceiveDrawer
          open={showReceiveDrawer}
          onOpenChange={setShowReceiveDrawer}
          publicKey={publicKey}
          copyAddress={copyAddress}
          direction={drawerDirection}
        />
      )}

      {/* Send UI - Modal for large screens, Drawer for small screens */}
      {drawerDirection === 'right' ? (
        <SendModal
          isOpen={showSendDrawer}
          onClose={() => setShowSendDrawer(false)}
          onSend={executeTransaction}
          balance={balance}
          isSending={isSending}
        />
      ) : (
        <SendDrawer
          open={showSendDrawer}
          onOpenChange={setShowSendDrawer}
          balance={balance}
          recipient={recipient}
          amountSol={amountSol}
          password={password}
          isSending={isSending}
          onRecipientChange={setRecipient}
          onAmountChange={setAmountSol}
          onPasswordChange={setPassword}
          onSend={sendSol}
          direction={drawerDirection}
        />
      )}

      {/* Modals for token create/import */}
      <CreateTokenModal isOpen={showCreateToken} onClose={() => setShowCreateToken(false)} onCreate={handleCreateToken} />
      <ImportTokenModal isOpen={showImportToken} onClose={() => setShowImportToken(false)} onImport={handleImportToken} />
    </div>
  )
}
