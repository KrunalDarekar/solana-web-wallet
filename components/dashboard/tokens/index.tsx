'use client'

import { RefreshCw, Clock, ArrowDown, ArrowUp, RotateCw } from 'lucide-react'
import React from 'react'

type TokensProps = {
  balance: number | null
  canRefresh: boolean
  lastRefreshed: Date | null
  onRefresh: () => void
  onReceive: () => void
  onSend: () => void
  onSwap: () => void
}

export default function TokensSection({
  balance,
  canRefresh,
  lastRefreshed,
  onRefresh,
  onReceive,
  onSend,
  onSwap,
}: TokensProps) {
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
      <p className="text-sm text-gray-500 mb-10">{lastRefreshed ? `Last updated: ${formatTime(lastRefreshed)}` : ''}</p>

      <div className="flex justify-center space-x-8 w-full max-w-md">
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
    </div>
  )
}


