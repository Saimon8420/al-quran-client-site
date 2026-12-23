import { NavLink, Link, Outlet, useLocation } from 'react-router'
import { useEffect } from 'react'
import { Icon } from './Icon'
import { Seal } from './Stitch'
import { PlayerBar } from './PlayerBar'
import { useStore, setSettings } from '@/lib/store'
import { About } from './About'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

const NAV = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/surah/1', label: 'Read', icon: 'read', match: /^\/(surah|juz|page)/ },
  { to: '/cards', label: 'Ayah cards', short: 'Cards', icon: 'card' },
  { to: '/my', label: 'My Quran', icon: 'me' },
  { to: '/search', label: 'Search', icon: 'search' },
]

export function Shell() {
  const { pathname } = useLocation()
  const theme = useStore((s) => s.settings.theme)
  const size = useStore((s) => s.settings.arabicSize)
  const last = useStore((s) => s.last)
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.style.setProperty('--ar-size', `${size}px`)
  }, [theme, size])
  // braces matter: newer Chrome returns a Promise from scrollTo, and React would treat it as a cleanup function and crash
  useEffect(() => {
    window.scrollTo(0, 0)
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
        <Popover>
          <PopoverTrigger asChild>
            <button className="nav info" aria-label="About this app"><Icon name="user" /></button>
          </PopoverTrigger>
          <PopoverContent side="right" align="end" className="w-64 p-1"><About open /></PopoverContent>
        </Popover>
        <About />
      </aside>
      <div className="main">
        <header className="mhead">
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10 }} aria-label="Al-Quran home"><Seal size={32} /><b>Al-Quran</b></Link>
          <Sheet>
            <SheetTrigger asChild>
              <button className="ib" aria-label="Menu"><Icon name="list" /></button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl bg-[var(--card)] px-3 pb-8">
              <SheetHeader className="pb-0"><SheetTitle>Menu</SheetTitle></SheetHeader>
              <Link className="nav" to="/search"><Icon name="search" /> Search</Link>
              <button className="nav" onClick={() => setSettings({ theme: theme === 'dark' ? 'light' : 'dark' })}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /> {theme === 'dark' ? 'Light' : 'Dark'} mode</button>
              <About open />
            </SheetContent>
          </Sheet>
        </header>
        <main className="page" id="main">
          <Outlet />
        </main>
      </div>
      <nav className="tabbar" aria-label="Main">
        {NAV.filter((n) => n.label !== 'Search').map((n) => (
          <NavLink key={n.to} to={n.label === 'Read' ? readTo : n.to} className={() => `tab${on(n) ? ' on' : ''}`}>
            <Icon name={n.icon} /> {n.short ?? n.label}
          </NavLink>
        ))}
      </nav>
      <PlayerBar />
    </div>
  )
}

