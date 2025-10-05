import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { wallets } from '@/lib/schema';
import { verifyToken, encryptPrivateKey } from '@/lib/auth';
import { eq } from 'drizzle-orm';
import { Keypair } from '@solana/web3.js';

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json(
        { error: 'Authorization token required' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const userWallets = await db
      .select()
      .from(wallets)
      .where(eq(wallets.userId, payload.userId));

    return NextResponse.json({ wallets: userWallets });
  } catch (error) {
    console.error('Get wallets error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json(
        { error: 'Authorization token required' },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const { keypair, name, password, mnemonic } = await request.json();

    if (!keypair || !password) {
      return NextResponse.json(
        { error: 'Keypair and password are required' },
        { status: 400 }
      );
    }

    // Convert keypair array back to Keypair object
    const solanaKeypair = Keypair.fromSecretKey(new Uint8Array(keypair));
    
    // Encrypt the private key
    const encryptedPrivateKey = encryptPrivateKey(solanaKeypair.secretKey, password);

    const newWallet = await db
      .insert(wallets)
      .values({
        userId: payload.userId,
        name: name || 'Wallet',
        publicKey: solanaKeypair.publicKey.toBase58(),
        encryptedPrivateKey,
        mnemonic: mnemonic || null,
      })
      .returning();

    return NextResponse.json({
      wallet: {
        id: newWallet[0].id,
        name: newWallet[0].name,
        publicKey: newWallet[0].publicKey,
        isActive: newWallet[0].isActive,
        createdAt: newWallet[0].createdAt,
      },
    });
  } catch (error) {
    console.error('Create wallet error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
