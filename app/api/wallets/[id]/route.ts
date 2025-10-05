import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { wallets } from '@/lib/schema';
import { verifyToken, createKeypairFromEncrypted } from '@/lib/auth';
import { eq, and } from 'drizzle-orm';

export async function GET(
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

    return NextResponse.json({
      wallet: {
        id: wallet[0].id,
        name: wallet[0].name,
        publicKey: wallet[0].publicKey,
        isActive: wallet[0].isActive,
        createdAt: wallet[0].createdAt,
      },
    });
  } catch (error) {
    console.error('Get wallet error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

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

    const { password } = await request.json();

    if (!password) {
      return NextResponse.json(
        { error: 'Password is required' },
        { status: 400 }
      );
    }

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

      return NextResponse.json({
        keypair: Array.from(keypair.secretKey),
        publicKey: keypair.publicKey.toBase58(),
      });
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid password' },
        { status: 401 }
      );
    }
  } catch (error) {
    console.error('Decrypt wallet error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
