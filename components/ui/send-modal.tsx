'use client';

import { useState } from 'react';
import { X } from 'lucide-react';

interface SendModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSend: (recipient: string, amount: number, password: string) => void;
  balance: number | null;
  isSending: boolean;
}

export default function SendModal({ 
  isOpen, 
  onClose, 
  onSend, 
  balance,
  isSending 
}: SendModalProps) {
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (recipient.trim() && amount.trim() && password.trim()) {
      onSend(recipient, Number(amount), password);
      setRecipient('');
      setAmount('');
      setPassword('');
    }
  };

  const handleClose = () => {
    setRecipient('');
    setAmount('');
    setPassword('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-xl p-6 w-full max-w-md">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Send SOL</h2>
          <button
            onClick={handleClose}
            className="p-1 hover:bg-gray-800 rounded-full"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Available Balance</label>
            <div className="text-xl font-bold text-white">{balance === null ? '0' : balance.toFixed(4)} SOL</div>
          </div>

          <div>
            <label htmlFor="recipient" className="block text-sm font-medium text-gray-400 mb-2">
              Recipient Address
            </label>
            <input
              id="recipient"
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Enter Solana address"
              className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label htmlFor="amount" className="block text-sm font-medium text-gray-400 mb-2">
              Amount (SOL)
            </label>
            <input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.0"
              step="0.000001"
              min="0"
              className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-400 mb-2">
              Wallet Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your wallet password"
              className="w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 py-3 px-4 rounded-lg font-medium bg-gray-700 text-gray-300 hover:bg-gray-600"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSending || !recipient.trim() || !amount.trim() || !password.trim()}
              className={`flex-1 py-3 px-4 rounded-lg font-medium ${
                isSending || !recipient.trim() || !amount.trim() || !password.trim()
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {isSending ? 'Sending...' : 'Send SOL'}
            </button>
          </div>
        </form>

        <div className="mt-4 text-center text-gray-500 text-sm">
          <p>Transaction fees will be deducted from your balance.</p>
          <p className="mt-1">Make sure to verify the recipient address before sending.</p>
        </div>
      </div>
    </div>
  );
}
