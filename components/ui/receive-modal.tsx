'use client';

import React from 'react';
import QRCode from 'react-qr-code';
import { Copy, X } from 'lucide-react';

interface ReceiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  publicKey: string;
  copyAddress: () => void;
}

export default function ReceiveModal({ 
  isOpen, 
  onClose, 
  publicKey, 
  copyAddress 
}: ReceiveModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Deposit</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-800 rounded-full"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
        
        <div className="flex flex-col items-center space-y-6">
          <div className="bg-white p-4 rounded-xl shadow-sm">
            <QRCode value={publicKey} size={192} level="H" />
          </div>
          
          {publicKey && (
            <div className="text-center text-gray-200 font-mono text-sm leading-6">
              <span className="block break-all">{publicKey.slice(0, Math.ceil(publicKey.length / 2))}</span>
              <span className="block break-all">{publicKey.slice(Math.ceil(publicKey.length / 2))}</span>
            </div>
          )}
          
          <button 
            onClick={copyAddress} 
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-xl text-white font-medium flex items-center gap-2"
          >
            <Copy className="w-4 h-4" />
            Copy address
          </button>
          
          <div className="text-center text-gray-400 text-sm pt-2">
            <p>This address can only receive</p>
            <p className="mt-1">assets on Solana.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
