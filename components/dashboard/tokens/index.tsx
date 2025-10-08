'use client'

import { RefreshCw, Clock, ArrowDown, ArrowUp, RotateCw, PlusCircle, Download } from 'lucide-react'
import React, { useEffect, useMemo, useState, useCallback } from 'react'
import { PublicKey, type Connection } from '@solana/web3.js'
import { getAssociatedTokenAddress, TOKEN_2022_PROGRAM_ID } from '@solana/spl-token'
import { getTokenMetadata } from '@solana/spl-token'

export type DiscoveredToken = { mint: string; symbol?: string; name?: string }

type TokensProps = {
  balance: number | null
  canRefresh: boolean
  lastRefreshed: Date | null
  onRefresh: () => void
  onReceive: () => void
  onSend: () => void
  onSwap: () => void
  onCreateToken?: () => void
  onImportToken?: () => void
  connection: Connection
  owner: string
  discoveredToken?: DiscoveredToken | null
  onTokenProcessed?: () => void
}

type MyTokenView = { mint: string; symbol?: string; name?: string; image?: string; balance?: number }

export default function TokensSection({
  balance,
  canRefresh,
  lastRefreshed,
  onRefresh,
  onReceive,
  onSend,
  onSwap,
  onCreateToken,
  onImportToken,
  connection,
  owner,
  discoveredToken,
  onTokenProcessed,
}: TokensProps) {
  const [myTokens, setMyTokens] = useState<MyTokenView[]>([])
  const [isInitialized, setIsInitialized] = useState(false)

  // Load/persist local list of mints
  useEffect(() => {
    try {
      const raw = localStorage.getItem('my-tokens')
      if (raw) {
        const arr: DiscoveredToken[] = JSON.parse(raw)
        setMyTokens(arr.map((t) => ({ mint: t.mint, symbol: t.symbol, name: t.name })))
      }
    } catch {}
    setIsInitialized(true)
  }, [])

  useEffect(() => {
    if (!isInitialized) return
    try {
      const compact = myTokens.map(({ mint, symbol, name }) => ({ mint, symbol, name }))
      localStorage.setItem('my-tokens', JSON.stringify(compact))
    } catch {}
  }, [myTokens, isInitialized])

  const addIfMissing = useCallback((t: DiscoveredToken) => {
    setMyTokens((prev) => (prev.some((x) => x.mint === t.mint) ? prev : [{ mint: t.mint, symbol: t.symbol, name: t.name }, ...prev]))
  }, [])

  useEffect(() => {
    if (discoveredToken && discoveredToken.mint) {
      addIfMissing(discoveredToken)
      onTokenProcessed?.()
    }
  }, [discoveredToken, addIfMissing, onTokenProcessed])

  // Resolve metadata + balances for tokens lacking them
  const ownerPk = useMemo(() => new PublicKey(owner), [owner])

  const resolveToken = useCallback(async (mintStr: string): Promise<Partial<MyTokenView>> => {
    try {
      const mintPk = new PublicKey(mintStr)
      // Balance
      const ata = await getAssociatedTokenAddress(mintPk, ownerPk, false, TOKEN_2022_PROGRAM_ID)
      const info = await connection.getAccountInfo(ata)
      let balNum: number | undefined = undefined
      if (info) {
        const bal = await connection.getTokenAccountBalance(ata)
        balNum = bal.value.uiAmount ?? 0
      }
      // Metadata via Token-2022 Metadata Pointer
      const tm = await getTokenMetadata(connection, mintPk, 'confirmed', TOKEN_2022_PROGRAM_ID).catch(() => null)
      let name: string | undefined = tm?.name || undefined
      let symbol: string | undefined = tm?.symbol || undefined
      let image: string | undefined = undefined
      const uri = tm?.uri
      if (uri) {
        try {
          const res = await fetch(uri)
          if (res.ok) {
            const json = await res.json()
            image = typeof json.image === 'string' ? json.image : undefined
            // Prefer on-chain name/symbol; fallback to JSON if missing
            if (!name && typeof json.name === 'string') name = json.name
            if (!symbol && typeof json.symbol === 'string') symbol = json.symbol
          }
        } catch {}
      }
      return { balance: balNum, name, symbol, image }
    } catch {
      return {}
    }
  }, [connection, ownerPk])

  useEffect(() => {
    (async () => {
      const unresolved = myTokens.filter((t) => t.balance === undefined || t.image === undefined)
      if (unresolved.length === 0) return
      const updates = await Promise.all(unresolved.map((t) => resolveToken(t.mint)))
      setMyTokens((prev) => prev.map((t) => {
        const upd = updates[unresolved.findIndex((u) => u.mint === t.mint)]
        if (!upd) return t
        return {
          ...t,
          balance: upd.balance ?? t.balance,
          name: upd.name ?? t.name,
          symbol: upd.symbol ?? t.symbol,
          image: upd.image ?? t.image,
        }
      }))
    })()
  }, [myTokens, resolveToken])

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }

  return (
    <div className="flex flex-col items-center">
      <div className="flex items-center mb-2">
        <h1 className="text-4xl font-bold">{balance === null ? '0.00' : balance.toFixed(2)} SOL</h1>
        <button
          onClick={onRefresh}
          disabled={!canRefresh}
          className={`ml-2 p-1 rounded-full ${canRefresh ? 'text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer' : 'text-gray-600'}`}
          title={canRefresh ? 'Refresh balance' : 'Can refresh again in 2 minutes'}
        >
          {canRefresh ? <RefreshCw className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
        </button>
      </div>
      <p className="text-sm text-gray-500 mb-6">{lastRefreshed ? `Last updated: ${formatTime(lastRefreshed)}` : ''}</p>

      <div className="flex justify-center space-x-8 w-full max-w-md mb-6">
        <button onClick={onReceive} className="flex flex-col items-center cursor-pointer">
          <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center mb-2">
            <ArrowDown className="w-5 h-5 text-blue-500" />
          </div>
          <span className="text-sm">Receive</span>
        </button>
        <button onClick={onSend} className="flex flex-col items-center cursor-pointer">
          <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center mb-2">
            <ArrowUp className="w-5 h-5 text-blue-500" />
          </div>
          <span className="text-sm">Send</span>
        </button>
        <button onClick={onSwap} className="flex flex-col items-center cursor-pointer">
          <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center mb-2">
            <RotateCw className="w-5 h-5 text-blue-500" />
          </div>
          <span className="text-sm">Swap</span>
        </button>
      </div>

      <div className="flex gap-3 mb-6">
        <button onClick={onCreateToken} className="px-4 py-2 rounded bg-blue-600 hover:bg-blue-700 text-white inline-flex items-center gap-2">
          <PlusCircle className="w-4 h-4" /> Create Token
        </button>
        <button onClick={onImportToken} className="px-4 py-2 rounded bg-gray-800 hover:bg-gray-700 text-gray-100 inline-flex items-center gap-2">
          <Download className="w-4 h-4" /> Import Token
        </button>
      </div>

      <div className="max-w-xl mx-auto w-full">
        <h3 className="text-lg font-semibold mb-3">My Tokens</h3>
        {myTokens.length === 0 ? (
          <div className="text-gray-500 text-sm">No tokens yet. Create or import one.</div>
        ) : (
          <ul className="space-y-2">
            {myTokens.map((t) => (
              <li key={t.mint} className="flex items-center justify-between bg-gray-900/60 rounded-lg px-4 py-3">
                <div className="flex items-center gap-3">
                  {t.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.image} alt={t.symbol || 'token'} className="w-8 h-8 rounded" />
                  ) : (
                    <div className="w-8 h-8 rounded bg-gray-800" />)
                  }
                  <div>
                    <div className="text-white font-medium">{t.symbol || 'Token'}</div>
                    <div className="text-gray-500 text-xs break-all">{t.mint}</div>
                  </div>
                </div>
                <div className="text-sm text-gray-200">{t.balance ?? '—'}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}


