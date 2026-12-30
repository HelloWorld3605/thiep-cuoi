export interface StoryChapterConfig {
  eyebrow: string
  title: string
  text: string
  img: string
  aspect: string
  tilt: string
}

export interface EventInfo {
  label?: string
  place: string
  addr?: string
  date: string
  time: string
  lunar: string
  map?: string
}

export interface FamilyInfo {
  lbl: string
  father: string
  mother: string
  addr: string
}

export interface AlbumPhoto {
  src: string
  thumb: string
  caption: string
}

export interface SideConfig {
  brideFirst?: boolean
  report: string
  invite: string
  ceremony: EventInfo
  party: EventInfo
  footer: string
}

export interface WeddingConfig {
  side: 'trai' | 'gai'
  groom: string
  bride: string
  fullGroom: string
  fullBride: string
  guestDefault: string
  guestName: string | null
  skipGate: boolean
  cover: string
  story: StoryChapterConfig[]
  quote: {
    en: string
    vi: string
  }
  famA: FamilyInfo
  famB: FamilyInfo
  report: string
  invite: string
  ceremony: EventInfo
  party: EventInfo
  footer: string
  weddingDate: Date
  weddingDay: number
  weddingMonth: number
  weddingYear: number
  weddingWeekday: string
  countdownTargetIso: string
  album: AlbumPhoto[]
  gift: {
    qr: string
    bankLines: string[]
  }
  thanks: string
  sheetUrl: string
}

const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']

const BASE = {
  groom: 'Nam Cường',
  bride: 'Minh Huệ',
  fullGroom: 'Nguyễn Nam Cường',
  fullBride: 'Phùng Thị Minh Huệ',
  guestDefault: 'Quý khách',
  cover: '/images/anh-bia.jpg',
  story: [
    {
      eyebrow: 'Lần đầu gặp gỡ',
      title: 'Năm lớp 10 ấy',
      text: 'Chúng mình gặp nhau năm lớp 10, khi còn là những cô cậu học trò áo trắng, chẳng ai nghĩ đó là khởi đầu của cả một chặng đường dài.',
      img: '/images/lop-10.jpg',
      aspect: 'aspect-[4/3]',
      tilt: '-rotate-[1.5deg]',
    },
    {
      eyebrow: 'Chín năm bên nhau',
      title: 'Cùng nhau lớn lên',
      text: 'Chín năm, từ sân trường đến giảng đường rồi những ngày đi làm, chúng mình đã cùng nhau trưởng thành qua bao vui buồn.',
      img: '/images/chin-nam.jpg',
      aspect: 'aspect-square',
      tilt: 'rotate-[1.5deg]',
    },
    {
      eyebrow: 'Về chung một nhà',
      title: 'Nói lời đồng ý',
      text: 'Và rồi sau chín năm thương nhau, anh đã ngỏ lời, em đã gật đầu để từ nay mình chung một nhà.',
      img: '/images/cau-hon.jpg',
      aspect: 'aspect-[3/4]',
      tilt: '-rotate-[1.2deg]',
    },
  ] satisfies StoryChapterConfig[],
  quote: {
    en: '“Whatever our souls are made of, his and mine are the same.”',
    vi: 'Dù tâm hồn ta được làm từ gì, thì của anh và của em vẫn là một.',
  },
  famA: {
    lbl: 'Nhà trai',
    father: 'Nguyễn Văn Chung',
    mother: 'Phùng Thị Nga',
    addr: 'Bình Phú - Tây Phương - Hà Nội',
  } satisfies FamilyInfo,
  famB: {
    lbl: 'Nhà gái',
    father: 'Phùng Văn Tâm',
    mother: 'Nguyễn Thị Hà Lan',
    addr: 'Bình Phú - Tây Phương - Hà Nội',
  } satisfies FamilyInfo,
  sides: {
    trai: {
      report: 'Lễ thành hôn của con trai chúng tôi',
      invite: 'tới dự lễ thành hôn của chúng mình',
      ceremony: {
        label: 'Lễ thành hôn được cử hành tại',
        place: 'Tư gia nhà trai',
        date: '2027-01-17',
        time: '12:00',
        lunar: 'Tức ngày 10 tháng 12 năm Bính Ngọ',
      },
      party: {
        place: 'Tư gia nhà trai',
        addr: '28 Đường Bưu Điện, Bình Phú, Tây Phương, Hà Nội',
        date: '2027-01-17',
        time: '',
        lunar: 'Tức ngày 10 tháng 12 năm Bính Ngọ',
        map: 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent('28 Đường Bưu Điện, Bình Phú, Tây Phương, Hà Nội'),
      },
      footer: 'Nam Cường & Minh Huệ · 17.01.2027',
    },
    gai: {
      brideFirst: true,
      report: 'Lễ vu quy của con gái chúng tôi',
      invite: 'tới dự lễ vu quy của chúng mình',
      ceremony: {
        label: 'Lễ vu quy được cử hành tại',
        place: 'Nhà Văn Hóa Bình Xá',
        date: '2027-01-16',
        time: '08:00',
        lunar: 'Tức ngày 09 tháng 12 năm Bính Ngọ',
      },
      party: {
        place: 'Nhà Văn Hóa Bình Xá',
        addr: 'Bình Phú, Tây Phương, Hà Nội',
        date: '2027-01-16',
        time: '16:00',
        lunar: 'Tức ngày 09 tháng 12 năm Bính Ngọ',
        map: 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent('Nhà Văn Hóa Bình Xá, Bình Phú, Tây Phương, Hà Nội'),
      },
      footer: 'Minh Huệ & Nam Cường · 16.01.2027',
    },
  } satisfies Record<'trai' | 'gai', SideConfig>,
  album: Array.from({ length: 10 }, (_, idx) => {
    const n = idx + 1
    return {
      src: `/images/album-${n}.jpg`,
      thumb: `/images/thumb/album-${n}.jpg`,
      caption: `Khoảnh khắc ${n}`,
    }
  }) satisfies AlbumPhoto[],
  gift: {
    qr: '',
    bankLines: ['MB Bank', 'STK: 0123 456 789', 'Chủ TK: Nguyễn Nam Cường'],
  },
  thanks: 'Sự hiện diện của quý khách là niềm vinh hạnh cho gia đình chúng tôi!',
  sheetUrl: '',
}

function parseLocalDate(iso: string): Date {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(iso)
  if (!m) return new Date(2027, 0, 17)
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

export function getWeddingConfig(): WeddingConfig {
  const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
  const side: 'trai' | 'gai' = params.get('nha') === 'gai' ? 'gai' : 'trai'
  const sideCfg = BASE.sides[side]
  const rawGuest = params.get('khach')?.trim() || null
  const skipGate = params.has('nogate')

  const groom = sideCfg.brideFirst ? BASE.bride : BASE.groom
  const bride = sideCfg.brideFirst ? BASE.groom : BASE.bride
  const fullGroom = sideCfg.brideFirst ? BASE.fullBride : BASE.fullGroom
  const fullBride = sideCfg.brideFirst ? BASE.fullGroom : BASE.fullBride
  const famA = sideCfg.brideFirst ? BASE.famB : BASE.famA
  const famB = sideCfg.brideFirst ? BASE.famA : BASE.famB

  const weddingDate = parseLocalDate(sideCfg.party.date)
  const targetTime = sideCfg.party.time || sideCfg.ceremony.time || '12:00'
  const [hh, mm] = targetTime.split(':').map((v) => v.padStart(2, '0'))
  const countdownTargetIso = `${sideCfg.party.date}T${hh || '12'}:${mm || '00'}:00+07:00`

  return {
    side,
    groom,
    bride,
    fullGroom,
    fullBride,
    guestDefault: BASE.guestDefault,
    guestName: rawGuest,
    skipGate,
    cover: BASE.cover,
    story: BASE.story,
    quote: BASE.quote,
    famA,
    famB,
    report: sideCfg.report,
    invite: sideCfg.invite,
    ceremony: sideCfg.ceremony,
    party: sideCfg.party,
    footer: sideCfg.footer,
    weddingDate,
    weddingDay: weddingDate.getDate(),
    weddingMonth: weddingDate.getMonth() + 1,
    weddingYear: weddingDate.getFullYear(),
    weddingWeekday: WEEKDAYS[weddingDate.getDay()],
    countdownTargetIso,
    album: BASE.album,
    gift: BASE.gift,
    thanks: BASE.thanks,
    sheetUrl: BASE.sheetUrl,
  }
}
