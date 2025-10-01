import { Keypair } from '@solana/web3.js'
import { mnemonicToSeedSync } from 'bip39'

export function generateKeypairFromMnemonic(mnemonic: string): Keypair {
  const seed = mnemonicToSeedSync(mnemonic)
  return Keypair.fromSeed(seed.slice(0, 32))
}

export function generateKeypairFromPrivateKey(privateKey: string): Keypair {
  // Remove any whitespace and convert to Uint8Array
  const cleanKey = privateKey.replace(/\s/g, '')
  const keyBytes = new Uint8Array(cleanKey.match(/.{1,2}/g)?.map(byte => parseInt(byte, 16)) || [])
  return Keypair.fromSecretKey(keyBytes)
}

export function storeKeypair(keypair: Keypair): void {
  const secretKey = Array.from(keypair.secretKey)
  localStorage.setItem('solana-keypair', JSON.stringify(secretKey))
}

export function getStoredKeypair(): Keypair | null {
  try {
    const stored = localStorage.getItem('solana-keypair')
    if (!stored) return null
    const secretKey = new Uint8Array(JSON.parse(stored))
    return Keypair.fromSecretKey(secretKey)
  } catch {
    return null
  }
}

export function hasStoredKeypair(): boolean {
  try {
    const stored = localStorage.getItem('solana-keypair')
    if (!stored) return false
    // Light validation: ensure it parses to an array of numbers
    const parsed = JSON.parse(stored)
    return Array.isArray(parsed) && parsed.length > 0
  } catch {
    return false
  }
}