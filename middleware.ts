import { next, rewrite } from '@vercel/functions'

export const config = {
  matcher: '/',
}

export default function middleware(request: Request) {
  const url = new URL(request.url)
  if (url.searchParams.has('khach') || url.searchParams.has('nha')) {
    const target = new URL('/api/og', url.origin)
    target.search = url.search
    return rewrite(target)
  }
  return next()
}
