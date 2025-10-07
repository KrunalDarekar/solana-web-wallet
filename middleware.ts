import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

const AUTH_HEADER = 'authorization'
const FORWARDED_USER_HEADER = 'x-user-id'

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Skip non-API and auth routes
  if (!pathname.startsWith('/api') || pathname.startsWith('/api/auth')) {
    return NextResponse.next()
  }

  const auth = req.headers.get(AUTH_HEADER)
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const token = auth.slice(7)

  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || '')
    const { payload } = await jwtVerify(token, secret)

    const userId = (payload as any).userId as string | undefined
    if (!userId) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    }

    const res = NextResponse.next()
    res.headers.set(FORWARDED_USER_HEADER, userId)
    return res
  } catch {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }
}

export const config = {
  matcher: ['/api/:path*'],
}
