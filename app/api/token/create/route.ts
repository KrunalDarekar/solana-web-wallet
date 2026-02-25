import { NextRequest, NextResponse } from 'next/server'
import { Connection, Keypair, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from '@solana/web3.js'
import { 
  TOKEN_2022_PROGRAM_ID, 
  createMint, 
  getOrCreateAssociatedTokenAccount, 
  mintTo, 
  setAuthority, 
  AuthorityType,
  getMintLen,
  createInitializeMetadataPointerInstruction,
  createInitializeMintInstruction,
  TYPE_SIZE,
  LENGTH_SIZE,
  ExtensionType,
} from '@solana/spl-token'
import { db } from '@/lib/db'
import { wallets } from '@/lib/schema'
import { createKeypairFromEncrypted } from '@/lib/auth'
import { SOLANA_RPC_URL } from '@/lib/config'
import { and, eq } from 'drizzle-orm'
import { uploadToSpaces } from '@/lib/storage'
import { createInitializeInstruction, pack } from '@solana/spl-token-metadata'

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id')
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Support multipart form-data for metadata+image, else JSON
    let form: FormData | null = null
    const contentType = request.headers.get('content-type') || ''
    if (contentType.includes('multipart/form-data')) {
      form = await request.formData()
    }

    // Extract inputs
    const walletId = form ? String(form.get('walletId') || '') : undefined
    const password = form ? String(form.get('password') || '') : undefined
    const decimalsRaw = form ? (form.get('decimals') as string | null) : null
    const fixedSupplyRaw = form ? (form.get('fixedSupply') as string | null) : null
    const totalSupplyRaw = form ? (form.get('totalSupply') as string | null) : null
    const mintAuthorityStr = form ? (form.get('mintAuthority') as string | null) : null
    const freezeAuthorityStr = form ? (form.get('freezeAuthority') as string | null) : null
    const name = form ? (form.get('name') as string | null) : null
    const symbol = form ? (form.get('symbol') as string | null) : null
    const description = form ? (form.get('description') as string | null) : null
    const imageFile = form ? (form.get('image') as File | null) : null

    let bodyJson: Record<string, unknown> | null = null
    if (!form) bodyJson = await request.json()

    const walletIdIn = walletId ?? bodyJson?.walletId
    const passwordIn = password ?? bodyJson?.password
    const decimalsIn = decimalsRaw ?? bodyJson?.decimals
    const fixedSupplyIn = fixedSupplyRaw ?? bodyJson?.fixedSupply
    const totalSupplyIn = totalSupplyRaw ?? bodyJson?.totalSupply
    const mintAuthorityIn = mintAuthorityStr ?? bodyJson?.mintAuthority
    const freezeAuthorityIn = freezeAuthorityStr ?? bodyJson?.freezeAuthority
    const nameIn = name ?? bodyJson?.name
    const symbolIn = symbol ?? bodyJson?.symbol
    const descriptionIn = description ?? bodyJson?.description
    const imageIn = imageFile ?? bodyJson?.image

    if (!walletIdIn || typeof walletIdIn !== 'string') {
      return NextResponse.json({ error: 'walletId is required' }, { status: 400 })
    }
    if (!passwordIn || typeof passwordIn !== 'string') {
      return NextResponse.json({ error: 'password is required' }, { status: 400 })
    }

    const tokenDecimals = Number(decimalsIn ?? 9)
    if (!Number.isInteger(tokenDecimals) || tokenDecimals < 0 || tokenDecimals > 9) {
      return NextResponse.json({ error: 'decimals must be an integer between 0 and 9' }, { status: 400 })
    }

    const [wallet] = await db
      .select()
      .from(wallets)
      .where(and(eq(wallets.id, walletIdIn), eq(wallets.userId, userId)))
      .limit(1)

    if (!wallet) return NextResponse.json({ error: 'Wallet not found' }, { status: 404 })

    let payerKeypair: Keypair
    try {
      payerKeypair = createKeypairFromEncrypted(wallet.encryptedPrivateKey, passwordIn)
    } catch {
      return NextResponse.json({ error: 'Invalid wallet password' }, { status: 401 })
    }

    const payerPk = payerKeypair.publicKey
    const mintAuthorityPk = mintAuthorityIn ? new PublicKey(mintAuthorityIn) : payerPk
    const freezeAuthorityPk = freezeAuthorityIn ? new PublicKey(freezeAuthorityIn) : payerPk

    const fixedSupply = ['true', true].includes(fixedSupplyIn as string | boolean)
    if (fixedSupply && !mintAuthorityPk.equals(payerPk)) {
      return NextResponse.json({ error: 'For fixedSupply, mintAuthority must be the current wallet public key' }, { status: 400 })
    }

    // Optional metadata/image upload to Spaces
    let imageUrl: string | undefined
    let metadataUrl: string | undefined

    if (imageIn instanceof File) {
      const bytes = await imageIn.arrayBuffer()
      const buffer = Buffer.from(bytes)
      const nameStr = (typeof nameIn === 'string' ? nameIn : null) || 'token'
      const safeName = nameStr.toLowerCase().replace(/[^a-z0-9-_]+/g, '-')
      const key = `tokens/${payerPk.toBase58()}/${Date.now()}-${safeName}.png`
      const uploaded = await uploadToSpaces(key, buffer, imageIn.type || 'image/png')
      imageUrl = uploaded.url
    }

    if (nameIn || symbolIn || descriptionIn || imageUrl) {
      const nameStr = typeof nameIn === 'string' ? nameIn : undefined
      const symbolStr = typeof symbolIn === 'string' ? symbolIn : undefined
      const descriptionStr = typeof descriptionIn === 'string' ? descriptionIn : undefined
      const metadata = {
        name: nameStr || undefined,
        symbol: symbolStr || undefined,
        description: descriptionStr || undefined,
        image: imageUrl || undefined,
      }
      const jsonKey = `tokens/${payerPk.toBase58()}/${Date.now()}-metadata.json`
      const uploadedMeta = await uploadToSpaces(jsonKey, Buffer.from(JSON.stringify(metadata)), 'application/json')
      metadataUrl = uploadedMeta.url
    }

    const connection = new Connection(SOLANA_RPC_URL, 'confirmed')

    // Create the mint. If metadata provided, use Token-2022 Metadata Pointer extension; else simple mint creation.
    let mint: PublicKey
    if (metadataUrl || nameIn || symbolIn) {
      const nameStr = typeof nameIn === 'string' ? nameIn : ''
      const symbolStr = typeof symbolIn === 'string' ? symbolIn : ''
      const mintKeypair = Keypair.generate()
      const metadata = {
        mint: mintKeypair.publicKey,
        name: nameStr.slice(0, 32),
        symbol: symbolStr.slice(0, 10),
        uri: (metadataUrl || '').slice(0, 200),
        additionalMetadata: [],
      }

      const mintLen = getMintLen([ExtensionType.MetadataPointer])
      const metadataLen = TYPE_SIZE + LENGTH_SIZE + pack(metadata).length
      const space = mintLen + metadataLen
      const lamports = await connection.getMinimumBalanceForRentExemption(space)

      const tx = new Transaction().add(
        SystemProgram.createAccount({
          fromPubkey: payerPk,
          newAccountPubkey: mintKeypair.publicKey,
          space: mintLen,
          lamports,
          programId: TOKEN_2022_PROGRAM_ID,
        }),
        createInitializeMetadataPointerInstruction(
          mintKeypair.publicKey,
          payerPk,
          mintKeypair.publicKey,
          TOKEN_2022_PROGRAM_ID
        ),
        createInitializeMintInstruction(
            mintKeypair.publicKey,
            tokenDecimals,
            mintAuthorityPk,
            freezeAuthorityPk,
            TOKEN_2022_PROGRAM_ID
          ),
        createInitializeInstruction({
          programId: TOKEN_2022_PROGRAM_ID,
          mint: mintKeypair.publicKey,
          metadata: mintKeypair.publicKey,
          name: nameStr.slice(0, 32),
          symbol: symbolStr.slice(0, 10),
          uri: (metadataUrl || '').slice(0, 200),
          mintAuthority: mintAuthorityPk,
          updateAuthority: payerPk,
        })
      )

      await sendAndConfirmTransaction(connection, tx, [payerKeypair, mintKeypair])
      mint = mintKeypair.publicKey
    } else {
      mint = await createMint(
        connection,
        payerKeypair,
        mintAuthorityPk,
        freezeAuthorityPk,
        tokenDecimals,
        undefined,
        undefined,
        TOKEN_2022_PROGRAM_ID
      )
    }

    let ataAddress: string | undefined
    let mintedAmount: string | undefined
    let mintAuthorityRevoked = false

    if (fixedSupply) {
      const totalSupplyStr = typeof totalSupplyIn === 'string' ? totalSupplyIn : String(totalSupplyIn ?? 0)
      const supply = BigInt(totalSupplyStr)
      if (supply <= 0) {
        return NextResponse.json({ error: 'totalSupply must be greater than 0 for fixedSupply' }, { status: 400 })
      }
      const baseUnits = supply * BigInt(10 ** tokenDecimals)
      const ata = await getOrCreateAssociatedTokenAccount(
        connection,
        payerKeypair,
        mint,
        payerPk,
        false,
        undefined,
        undefined,
        TOKEN_2022_PROGRAM_ID
      )
      ataAddress = ata.address.toBase58()

      await mintTo(
        connection,
        payerKeypair,
        mint,
        ata.address,
        payerKeypair,
        Number(baseUnits),
        [],
        undefined,
        TOKEN_2022_PROGRAM_ID
      )
      mintedAmount = baseUnits.toString()

      await setAuthority(
        connection,
        payerKeypair,
        mint,
        payerKeypair,
        AuthorityType.MintTokens,
        null,
        [],
        undefined,
        TOKEN_2022_PROGRAM_ID
      )
      mintAuthorityRevoked = true
    }

    return NextResponse.json({
      success: true,
      mint: mint.toBase58(),
      programId: TOKEN_2022_PROGRAM_ID.toBase58(),
      decimals: tokenDecimals,
      fixedSupply,
      mintedAmount,
      destinationAta: ataAddress,
      mintAuthorityRevoked,
      imageUrl,
      metadataUrl,
    })
  } catch (error: unknown) {
    console.error('Token-2022 create error:', error)
    return NextResponse.json({ error: 'Failed to create token' }, { status: 500 })
  }
}
