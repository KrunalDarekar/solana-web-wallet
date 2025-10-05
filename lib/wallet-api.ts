import { Keypair } from '@solana/web3.js';

export interface Wallet {
  id: string;
  name: string;
  publicKey: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateWalletData {
  keypair: number[];
  name?: string;
  password: string;
  mnemonic?: string;
}

export class WalletAPI {
  private token: string;

  constructor(token: string) {
    this.token = token;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const response = await fetch(endpoint, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.token}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  }

  async getWallets(): Promise<Wallet[]> {
    const data = await this.request('/api/wallets');
    return data.wallets;
  }

  async createWallet(walletData: CreateWalletData): Promise<Wallet> {
    const data = await this.request('/api/wallets', {
      method: 'POST',
      body: JSON.stringify(walletData),
    });
    return data.wallet;
  }

  async getWallet(id: string): Promise<Wallet> {
    const data = await this.request(`/api/wallets/${id}`);
    return data.wallet;
  }

  async decryptWallet(id: string, password: string): Promise<{ keypair: number[]; publicKey: string }> {
    const data = await this.request(`/api/wallets/${id}`, {
      method: 'POST',
      body: JSON.stringify({ password }),
    });
    return data;
  }

  async getKeypair(walletId: string, password: string): Promise<Keypair> {
    const { keypair } = await this.decryptWallet(walletId, password);
    return Keypair.fromSecretKey(new Uint8Array(keypair));
  }

  async sendTransaction(walletId: string, password: string, recipient: string, amount: number): Promise<{ signature: string; newBalance: number }> {
    const data = await this.request(`/api/wallets/${walletId}/send`, {
      method: 'POST',
      body: JSON.stringify({ password, recipient, amount }),
    });
    return data;
  }
}
