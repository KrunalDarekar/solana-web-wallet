'use client'

import React from 'react'
import QRCode from 'react-qr-code'
import { Copy, X } from 'lucide-react'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerClose } from '@/components/ui/drawer'

type ReceiveDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  publicKey: string
  copyAddress: () => void
  direction: 'bottom' | 'right'
}

export default function ReceiveDrawer({ open, onOpenChange, publicKey, copyAddress, direction }: ReceiveDrawerProps) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction={direction}>
      <DrawerContent className="bg-gray-950 text-white">
        <DrawerHeader className="border-b border-gray-800 pb-4">
          <div className="flex justify-between items-center">
            <DrawerTitle className="text-xl font-semibold text-white">Deposit</DrawerTitle>
            <DrawerClose className="p-1 rounded-full hover:bg-gray-800">
              <X className="w-5 h-5" />
            </DrawerClose>
          </div>
        </DrawerHeader>
        <div className="p-6 flex flex-col items-center space-y-6">
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <QRCode value={publicKey} size={192} level="H" />
          </div>
          {publicKey && (
            <div className="text-center text-gray-200 font-mono text-sm leading-6">
              <span className="block break-all">{publicKey.slice(0, Math.ceil(publicKey.length / 2))}</span>
              <span className="block break-all">{publicKey.slice(Math.ceil(publicKey.length / 2))}</span>
            </div>
          )}
          <button onClick={copyAddress} className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl text-white font-medium flex items-center gap-2">
            <Copy className="w-4 h-4" />
            Copy address
          </button>
          <div className="text-center text-gray-400 text-sm pt-2">
            <p>This address can only receive</p>
            <p className="mt-1">assets on Solana.</p>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}


