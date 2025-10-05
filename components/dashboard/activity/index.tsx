'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
  Connection,
  LAMPORTS_PER_SOL,
  PublicKey,
  GetVersionedTransactionConfig,
  VersionedTransactionResponse,
} from '@solana/web3.js'
import { Check, ExternalLink, ChevronLeft } from 'lucide-react'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from '@/components/ui/drawer'

type ActivitySectionProps = {
  publicKey: string
  connection: Connection
}

type TxItem = {
  signature: string
  slot: number
  blockTime?: number | null
  feeLamports?: number
  status: 'Confirmed' | 'Failed'
  source?: string
  feePayer?: string
}

export default function ActivitySection({ publicKey, connection }: ActivitySectionProps) {
  const [items, setItems] = useState<TxItem[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const [selected, setSelected] = useState<TxItem | null>(null)
  const [drawerDirection, setDrawerDirection] = useState<'bottom' | 'right'>('bottom')

  const explorerBase = 'https://solscan.io/tx/'

  useEffect(() => {
    if (!publicKey) return
    let cancelled = false
    const run = async () => {
      setLoading(true)
      setError('')
      try {
        const address = new PublicKey(publicKey)
        const sigInfos = await connection.getSignaturesForAddress(address, { limit: 10 })
        const signatures = sigInfos.map((s) => s.signature)
        const txs = await Promise.all(
          signatures.map(async (sig): Promise<TxItem> => {
            try {
              const cfg: GetVersionedTransactionConfig = { maxSupportedTransactionVersion: 0 }
              const tx: VersionedTransactionResponse | null = await connection.getTransaction(sig, cfg)
              if (!tx) {
                return {
                  signature: sig,
                  slot: 0,
                  status: 'Confirmed' as const,
                }
              }
              // Best-effort source and payer extraction across message versions
              const accountKeys = tx.transaction.message.getAccountKeys?.()
              const feePayer = accountKeys?.get(0)?.toBase58()
              const source = 'System Program'
              return {
                signature: sig,
                slot: tx.slot,
                blockTime: tx.blockTime,
                feeLamports: tx.meta?.fee ?? undefined,
                status: tx.meta?.err ? 'Failed' : 'Confirmed',
                source,
                feePayer,
              }
            } catch {
              return { signature: sig, slot: 0, status: 'Confirmed' as const }
            }
          })
        )
        if (!cancelled) setItems(txs)
      } catch (e) {
        if (!cancelled) setError('Failed to load activity')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [publicKey, connection])

  // Match dashboard drawers: bottom on small screens, right on large screens
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)')
    const update = () => setDrawerDirection(media.matches ? 'right' : 'bottom')
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  const formatDate = (ts?: number | null) => {
    if (!ts) return ''
    const d = new Date(ts * 1000)
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const formatTime = (ts?: number | null) => {
    if (!ts) return ''
    const d = new Date(ts * 1000)
    return d.toLocaleTimeString(undefined, { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })
  }

  const todaysDate = items[0]?.blockTime ? formatDate(items[0].blockTime) : ''

  return (
    <div className="max-w-lg mx-auto w-full">
      {loading && (
        <div className="flex justify-center py-12 text-gray-400 text-sm">Loading activity…</div>
      )}
      {!loading && error && (
        <div className="flex justify-center py-12 text-red-400 text-sm">{error}</div>
      )}
      {!loading && !error && (
        <div className="space-y-4">
          {todaysDate && <div className="text-sm text-gray-400 px-4">{todaysDate}</div>}
          {items.map((tx) => (
            <button
              key={tx.signature}
              onClick={() => setSelected(tx)}
              className="w-full text-left px-4"
            >
              <div className="bg-gray-900/60 hover:bg-gray-900 transition-colors rounded-xl p-4 flex items-center gap-3">
                <Check className="w-5 h-5 text-gray-500" />
                <div className="flex-1">
                  <div className="text-white font-medium">{tx.source || 'App Interaction'}</div>
                  <div className="text-gray-500 text-sm">{tx.signature.slice(0, 4)}…{tx.signature.slice(-4)}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Details Drawer */}
      <Drawer open={!!selected} onOpenChange={(o) => !o && setSelected(null)} direction={drawerDirection}>
        <DrawerContent className="bg-gray-950 text-white">
          <DrawerHeader className="border-b border-gray-800 pb-4">
            <div className="flex justify-between items-center">
              <DrawerTitle className="text-xl font-semibold text-white">{selected?.source || 'App Interaction'}</DrawerTitle>
              <DrawerClose className="p-1 rounded-full hover:bg-gray-800">{/* implicit close */}</DrawerClose>
            </div>
          </DrawerHeader>
          {selected && (
            <div className="p-6">
              <div className="flex items-center justify-center py-6">
                <Check className="w-12 h-12 text-gray-500" />
              </div>
              <div className="bg-gray-900/60 rounded-xl overflow-hidden">
                <Row label="Date" value={`${formatDate(selected.blockTime)} ${formatTime(selected.blockTime)}`} />
                <Row label="Source" value={selected.source || 'System Program'} />
                <Row label="Network Fee" value={`${((selected.feeLamports ?? 0) / LAMPORTS_PER_SOL).toFixed(6)} SOL`} />
                <Row label="Network Fee Payer" value={shorten(selected.feePayer)} />
                <Row label="Status" value={selected.status} valueClass={selected.status === 'Confirmed' ? 'text-green-500' : 'text-red-500'} />
                <Row
                  label="Signature"
                  value={
                    <a
                      className="text-blue-400 hover:underline inline-flex items-center gap-1"
                      href={`${explorerBase}${selected.signature}?cluster=devnet`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {shorten(selected.signature)} <ExternalLink className="w-3 h-3" />
                    </a>
                  }
                />
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  )
}

function Row({ label, value, valueClass }: { label: string; value: React.ReactNode; valueClass?: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-4 border-t border-gray-800 first:border-t-0">
      <div className="text-gray-400 text-sm">{label}</div>
      <div className={`text-sm ${valueClass ?? ''}`}>{value}</div>
    </div>
  )
}

function shorten(v?: string) {
  if (!v) return ''
  return `${v.slice(0, 3)}…${v.slice(-4)}`
}


