import { NavLink, Link, Outlet, useLocation } from 'react-router'
import { useEffect, useState } from 'react'
import { Icon } from './Icon'
import { Seal } from './Stitch'
import { PlayerBar } from './PlayerBar'
import { useStore, setSettings } from '@/lib/store'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'

const NAV = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/surah/1', label: 'Read', icon: 'read', match: /^\/(surah|juz|page|hizb|manzil|ruku)/ },
  { to: '/cards', label: 'Ayah cards', short: 'Cards', icon: 'card' },
  { to: '/my', label: 'My Quran', icon: 'me' },
  { to: '/search', label: 'Search', icon: 'search' },
  { to: '/downloads', label: 'Downloads', icon: 'dl' },
  { to: '/about', label: 'About', icon: 'heart' },
]

/** On phones these live in the menu; the tab bar keeps the four main places. */
const MORE = ['/search', '/downloads', '/about']

export function Shell() {
  const { pathname } = useLocation()
  const theme = useStore((s) => s.settings.theme)
  const size = useStore((s) => s.settings.arabicSize)
  const font = useStore((s) => s.settings.font)
  const bold = useStore((s) => s.settings.bold)
  const last = useStore((s) => s.last)
  const [menu, setMenu] = useState(false)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.style.setProperty('--ar-size', `${size}px`)
    document.documentElement.style.setProperty('--ar-font', `'${font}'`)
    document.documentElement.style.setProperty('--ar-weight', bold ? '700' : '400')
  }, [theme, size, font, bold])
  // braces matter: newer Chrome returns a Promise from scrollTo, and React would treat it as a cleanup function and crash
  useEffect(() => {
    window.scrollTo(0, 0)
    setMenu(false)
  }, [pathname])
  const readTo = last ? `/surah/${last.s}#${last.a}` : '/surah/1'
  const on = (n: (typeof NAV)[number]) => (n.match ? n.match.test(pathname) : n.end ? pathname === n.to : pathname.startsWith(n.to))

  return (
    <div className="shell">
      <aside className="side" aria-label="Main">
        <Link to="/" className="brand" aria-label="Al-Quran home">
          <Seal />
          <b>Al-Quran</b>
        </Link>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.label === 'Read' ? readTo : n.to} className={() => `nav${on(n) ? ' on' : ''}`}>
            <Icon name={n.icon} /> <span className="lbl-t">{n.label}</span>
          </NavLink>
        ))}
        <span className="sp" />
        <button className="nav" onClick={() => setSettings({ theme: theme === 'dark' ? 'light' : 'dark' })} aria-label="Switch dark or light mode">
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} /> <span className="lbl-t">{theme === 'dark' ? 'Light' : 'Dark'} mode</span>
        </button>
      </aside>
      <div className="main">
        <header className="mhead">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }} aria-label="Al-Quran home"><Seal size={32} /><b>Al-Quran</b></Link>
          <Sheet open={menu} onOpenChange={setMenu}>
            <SheetTrigger asChild>
              <button className="ib" aria-label="Menu"><Icon name="list" /></button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl bg-[var(--card)] px-3 pb-8">
              <SheetHeader className="pb-0"><SheetTitle>Menu</SheetTitle></SheetHeader>
              {NAV.filter((n) => MORE.includes(n.to)).map((n) => <Link key={n.to} className="nav" to={n.to}><Icon name={n.icon} /> {n.label}</Link>)}
              <button className="nav" onClick={() => setSettings({ theme: theme === 'dark' ? 'light' : 'dark' })}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /> {theme === 'dark' ? 'Light' : 'Dark'} mode</button>
            </SheetContent>
          </Sheet>
        </header>
        <main className="page" id="main">
          <Outlet />
        </main>
      </div>
      <nav className="tabbar" aria-label="Main">
        {NAV.filter((n) => !MORE.includes(n.to)).map((n) => (
          <NavLink key={n.to} to={n.label === 'Read' ? readTo : n.to} className={() => `tab${on(n) ? ' on' : ''}`}>
            <Icon name={n.icon} /> {n.short ?? n.label}
          </NavLink>
        ))}
      </nav>
      <PlayerBar />
    </div>
  )
}

