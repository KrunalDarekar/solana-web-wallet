import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { wallets } from '@/lib/schema';
import { verifyToken, createKeypairFromEncrypted } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';
import { Connection, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import { SOLANA_RPC_URL } from '@/lib/config';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const { password, recipient, amount } = await request.json();

    if (!password || !recipient || !amount) {
      return NextResponse.json(
        { error: 'Password, recipient, and amount are required' },
        { status: 400 }
      );
    }

    // Get the wallet
    const wallet = await db
      .select()
      .from(wallets)
      .where(
        and(
          eq(wallets.id, params.id),
          eq(wallets.userId, payload.userId)
        )
      )
      .limit(1);

    if (wallet.length === 0) {
      return NextResponse.json(
        { error: 'Wallet not found' },
        { status: 404 }
      );
    }

    try {
      // Decrypt the private key
      const keypair = createKeypairFromEncrypted(
        wallet[0].encryptedPrivateKey,
        password
      );

      // Validate recipient address
      let to: PublicKey;
      try {
        to = new PublicKey(recipient);
      } catch {
        return NextResponse.json(
          { error: 'Invalid recipient address' },
          { status: 400 }
        );
      }

      // Validate amount
      const amountNum = Number(amount);
      if (!Number.isFinite(amountNum) || amountNum <= 0) {
        return NextResponse.json(
          { error: 'Enter a valid amount' },
          { status: 400 }
        );
      }

      // Create and send transaction
      const connection = new Connection(SOLANA_RPC_URL, 'confirmed');
      
      const ix = SystemProgram.transfer({ 
        fromPubkey: keypair.publicKey, 
        toPubkey: to, 
        lamports: Math.round(amountNum * LAMPORTS_PER_SOL) 
      });
      
      const tx = new Transaction().add(ix);
      const signature = await connection.sendTransaction(tx, [keypair]);
      
      // Wait for confirmation
      await connection.confirmTransaction(signature, 'confirmed');

      // Get updated balance
      const newBalance = await connection.getBalance(keypair.publicKey);

      return NextResponse.json({
        success: true,
        signature,
        newBalance: newBalance / LAMPORTS_PER_SOL,
      });
    } catch (error) {
      if (error instanceof Error && error.message.includes('Invalid password')) {
        return NextResponse.json(
          { error: 'Invalid wallet password' },
          { status: 401 }
        );
      }
      
      console.error('Transaction error:', error);
      return NextResponse.json(
        { error: 'Transaction failed' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Send transaction error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
