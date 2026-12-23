import { Icon } from './Icon'
const DEV = {
  name: 'Md. Latiful Kabir',
  portfolio: 'https://my-portfolio-seven-delta-60.vercel.app/',
  github: 'https://github.com/Saimon8420',
  apps: [
    { name: 'Falah — prayer times', url: 'https://falah-dev.vercel.app/' },
    { name: 'Hadith Explorer', url: 'https://hadith-explorer-bay.vercel.app/' },
    { name: 'Awqat — timetables', url: 'https://awqat-dev.vercel.app/' },
  ],
}
/** Developer + more apps + credits, folded like an FAQ row. */
export function About({ open = false }: { open?: boolean }) {
  return (
    <details className="acc" open={open}>
      <summary>
        <Icon name="user" size={18} /> About this app <span className="chev"><Icon name="down" size={16} /></span>
      </summary>
      <div className="accb">
        <span className="lb">Developer</span>
        <a href={DEV.portfolio} target="_blank" rel="noopener">{DEV.name}</a>
        <a href={DEV.portfolio} target="_blank" rel="noopener">Portfolio ↗</a>
        <a href={DEV.github} target="_blank" rel="noopener">GitHub ↗</a>
        <span className="lb">More apps</span>
        {DEV.apps.map((a) => (
          <a key={a.url} href={a.url} target="_blank" rel="noopener">{a.name}</a>
        ))}
        <p className="credit">Text: Tanzil via alquran.cloud · Translations: Muhiuddin Khan, Zohurul Hoque, Saheeh International · Audio: Islamic Network · Free, no ads</p>
      </div>
    </details>
  )
}
