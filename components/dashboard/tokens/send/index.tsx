'use client'

import React from 'react'
import { X } from 'lucide-react'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from '@/components/ui/drawer'

type SendDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  balance: number | null
  recipient: string
  amountSol: string
  password: string
  isSending: boolean
  onRecipientChange: (v: string) => void
  onAmountChange: (v: string) => void
  onPasswordChange: (v: string) => void
  onSend: () => void
  direction: 'bottom' | 'right'
}

export default function SendDrawer({
  open,
  onOpenChange,
  balance,
  recipient,
  amountSol,
  password,
  isSending,
  onRecipientChange,
  onAmountChange,
  onPasswordChange,
  onSend,
  direction,
}: SendDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction={direction}>
      <DrawerContent className="bg-gray-950 text-white">
        <DrawerHeader className="border-b border-gray-800 pb-4">
          <div className="flex justify-between items-center">
            <DrawerTitle className="text-xl font-semibold text-white">Send SOL</DrawerTitle>
            <DrawerClose className="p-1 rounded-full hover:bg-gray-800">
              <X className="w-5 h-5" />
            </DrawerClose>
          </div>
        </DrawerHeader>
        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Available Balance</label>
            <div className="text-xl font-bold">{balance === null ? '0' : balance.toFixed(4)} SOL</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Recipient Address</label>
            <input
              value={recipient}
              onChange={(e) => onRecipientChange(e.target.value)}
              placeholder="Enter Solana address"
              className="w-full rounded-lg border border-gray-800 bg-black px-4 py-2 outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Amount (SOL)</label>
            <input
              value={amountSol}
              onChange={(e) => onAmountChange(e.target.value)}
              placeholder="0.0"
              type="number"
              step="0.000001"
              min="0"
              className="w-full rounded-lg border border-gray-800 bg-black px-4 py-2 outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Wallet Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              placeholder="Enter your wallet password"
              className="w-full rounded-lg border border-gray-800 bg-black px-4 py-2 outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={onSend}
            disabled={isSending || !recipient.trim() || !amountSol.trim() || !password.trim()}
            className={`w-full rounded-lg px-4 py-3 text-sm font-medium ${
              isSending || !recipient.trim() || !amountSol.trim() || !password.trim()
                ? 'bg-neutral-800 text-gray-500 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {isSending ? 'Sending…' : 'Send SOL'}
          </button>
          <div className="text-center text-gray-500 text-sm pt-2">
            <p>Transaction fees will be deducted from your balance.</p>
            <p className="mt-1">Make sure to verify the recipient address before sending.</p>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}


