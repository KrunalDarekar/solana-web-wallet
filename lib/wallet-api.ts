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
        'Authorization': `Bearer ${this.token}`,
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      let error = 'Request failed';
      try { error = (await response.json()).error || error; } catch {}
      throw new Error(error);
    }

    const ct = response.headers.get('content-type') || '';
    if (ct.includes('application/json')) return response.json();
    return response.text();
  }

  async getWallets(): Promise<Wallet[]> {
    const data = await this.request('/api/wallets');
    return (data as Record<string, unknown>).wallets as Wallet[];
  }

  async createWallet(walletData: CreateWalletData): Promise<Wallet> {
    const data = await this.request('/api/wallets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(walletData),
    });
    return (data as Record<string, unknown>).wallet as Wallet;
  }

  async getWallet(id: string): Promise<Wallet> {
    const data = await this.request(`/api/wallets/${id}`);
    return (data as Record<string, unknown>).wallet as Wallet;
  }

  async decryptWallet(id: string, password: string): Promise<{ keypair: number[]; publicKey: string }> {
    const data = await this.request(`/api/wallets/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    return data as { keypair: number[]; publicKey: string };
  }

  async getKeypair(walletId: string, password: string): Promise<Keypair> {
    const { keypair } = await this.decryptWallet(walletId, password);
    return Keypair.fromSecretKey(new Uint8Array(keypair));
  }

  async sendTransaction(walletId: string, password: string, recipient: string, amount: number): Promise<{ signature: string; newBalance: number }> {
    const data = await this.request(`/api/wallets/${walletId}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password, recipient, amount }),
    });
    return data as { signature: string; newBalance: number };
  }

  async createToken(params: { walletId: string; password: string; name: string; symbol: string; description?: string; decimals: number; totalSupply: string; image?: File }): Promise<Record<string, unknown>> {
    console.log("here image", params.image)
    const fd = new FormData();
    fd.append('walletId', params.walletId);
    fd.append('password', params.password);
    fd.append('name', params.name);
    fd.append('symbol', params.symbol);
    if (params.description) fd.append('description', params.description);
    fd.append('decimals', String(params.decimals));
    fd.append('fixedSupply', 'true');
    fd.append('totalSupply', params.totalSupply);
    if (params.image) fd.append('image', params.image);
    const data = await this.request('/api/token/create', { method: 'POST', body: fd });
    return data;
  }
}
