import { Keypair } from '@solana/web3.js'
import { mnemonicToSeedSync } from 'bip39'
import bs58 from 'bs58'

export function generateKeypairFromMnemonic(mnemonic: string): Keypair {
  const seed = mnemonicToSeedSync(mnemonic)
  return Keypair.fromSeed(seed.slice(0, 32))
}

export function generateKeypairFromPrivateKey(privateKey: string): Keypair {
  // Remove any whitespace
  const cleanKey = privateKey.replace(/\s/g, '')
  
  try {
    const keyBytes = bs58.decode(cleanKey)
    return Keypair.fromSecretKey(keyBytes)
  } catch {
    try {
      const keyBytes = new Uint8Array(cleanKey.match(/.{1,2}/g)?.map(byte => parseInt(byte, 16)) || [])
      return Keypair.fromSecretKey(keyBytes)
    } catch (error) {
      throw new Error('Invalid private key format. Please provide a valid base58 or hex encoded private key.')
    }
  }
}

// Note: These functions are deprecated as we now use database storage
// Kept for backward compatibility during migration period

export function storeKeypair(keypair: Keypair): void {
  console.warn('storeKeypair is deprecated. Use database storage instead.')
  // No longer storing in localStorage
}

export function getStoredKeypair(): Keypair | null {
  console.warn('getStoredKeypair is deprecated. Use database storage instead.')
  return null
}

export function hasStoredKeypair(): boolean {
  console.warn('hasStoredKeypair is deprecated. Use database storage instead.')
  return false
}