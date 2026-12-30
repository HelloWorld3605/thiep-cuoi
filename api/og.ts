const DEFAULT_ORIGIN = 'https://thiep-cuoi-one-ashen.vercel.app'
const SHARE_IMAGE_PATH = '/images/share.jpg?v=2'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function resolveOrigin(request: Request): string {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
  if (!host) return DEFAULT_ORIGIN
  const proto = request.headers.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto.split(',')[0].trim()}://${host.split(',')[0].trim()}`
}

function replaceMetaContent(html: string, attr: 'name' | 'property', key: string, value: string): string {
  const escaped = escapeHtml(value)
  const safeKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`(<meta\\s+${attr}="${safeKey}"\\s+content=")[^"]*("[^>]*>)`, 'i')
  return html.replace(pattern, (_, open: string, close: string) => `${open}${escaped}${close}`)
}

function replaceCanonical(html: string, href: string): string {
  const escaped = escapeHtml(href)
  return html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*("[^>]*>)/i, (_, open: string, close: string) => `${open}${escaped}${close}`)
}

function replaceTitle(html: string, title: string): string {
  const escaped = escapeHtml(title)
  return html.replace(/(<title>)[\s\S]*?(<\/title>)/i, (_, open: string, close: string) => `${open}${escaped}${close}`)
}

export async function GET(request: Request): Promise<Response> {
  const reqUrl = new URL(request.url)
  const origin = resolveOrigin(request)

  try {
    const isBrideSide = reqUrl.searchParams.get('nha') === 'gai'
    const rawGuest = reqUrl.searchParams.get('khach') ?? ''
    const guest = rawGuest.replace(/\s+/g, ' ').trim().slice(0, 80)

    const couple = isBrideSide ? 'Minh Huệ & Nam Cường' : 'Nam Cường & Minh Huệ'
    const dateShort = isBrideSide ? '16.01.2027' : '17.01.2027'
    const dateFull = isBrideSide ? 'Thứ bảy, 16.01.2027' : 'Chủ nhật, 17.01.2027'
    const ceremony = isBrideSide ? 'lễ vu quy' : 'lễ thành hôn'

    const siteName = `Thiệp cưới ${couple}`
    const title = guest ? `Thiệp mời ${guest} · ${siteName}` : `${siteName} · ${dateShort}`
    const description = guest
      ? `Trân trọng kính mời ${guest} tới dự ${ceremony} của ${couple} — ${dateFull}. Chạm để mở thiệp.`
      : `Trân trọng kính mời bạn tới dự ${ceremony} của ${couple} — ${dateFull}. Chạm để mở thiệp.`

    const canonicalParams = new URLSearchParams()
    if (isBrideSide) canonicalParams.set('nha', 'gai')
    if (guest) canonicalParams.set('khach', guest)
    const canonicalQuery = canonicalParams.toString()
    const canonicalUrl = canonicalQuery ? `${origin}/?${canonicalQuery}` : `${origin}/`

    const imageUrl = `${origin}${SHARE_IMAGE_PATH}`
    const imageAlt = `Thiệp mời cưới ${couple}`

    const indexRes = await fetch(`${origin}/index.html`, {
      headers: { Accept: 'text/html' },
    })
    if (!indexRes.ok) {
      throw new Error(`Failed to fetch index.html: ${indexRes.status}`)
    }

    let html = await indexRes.text()
    html = replaceTitle(html, title)
    html = replaceCanonical(html, canonicalUrl)
    html = replaceMetaContent(html, 'name', 'description', description)
    html = replaceMetaContent(html, 'property', 'og:site_name', siteName)
    html = replaceMetaContent(html, 'property', 'og:url', canonicalUrl)
    html = replaceMetaContent(html, 'property', 'og:title', title)
    html = replaceMetaContent(html, 'property', 'og:description', description)
    html = replaceMetaContent(html, 'property', 'og:image', imageUrl)
    html = replaceMetaContent(html, 'property', 'og:image:secure_url', imageUrl)
    html = replaceMetaContent(html, 'property', 'og:image:alt', imageAlt)
    html = replaceMetaContent(html, 'name', 'twitter:title', title)
    html = replaceMetaContent(html, 'name', 'twitter:description', description)
    html = replaceMetaContent(html, 'name', 'twitter:image', imageUrl)

    return new Response(html, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
      },
    })
  } catch (error) {
    console.error('OG preview handler failed:', error)
    return Response.redirect(`${origin}/index.html${reqUrl.search}`, 302)
  }
}
