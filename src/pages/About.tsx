import { Icon } from '@/components/Icon'
import { QuranStar } from '@/components/Loader'
import { useSeo } from '@/lib/seo'

const L = ({ to, name, sub }: { to: string; name: string; sub: string }) => (
  <a className="ab-l" href={to} target="_blank" rel="noopener"><span className="rs-t"><b>{name}</b><small>{sub}</small></span><Icon name="out" size={16} /></a>
)

export function AboutPage() {
  useSeo('About this app and credits | Al-Quran', 'Who made this Quran app, and thanks to Al Quran Cloud, Islamic Network, Tanzil and EveryAyah for the text and recitations.')
  return (
    <div className="ab">
      <h1 className="h1">About this app</h1>
      <div className="love">
        <div>
          <h2>Made for the love of the Quran</h2>
          <p>This app is free, with no ads and no account. If it helps you read even one ayah today, it has done its job. Please remember me, and everyone whose work made it possible, in your dua.</p>
        </div>
        <QuranStar />
      </div>
      <div className="ab-2">
        <section>
          <h2 className="h3">Developer</h2>
          <L to="https://my-portfolio-seven-delta-60.vercel.app/" name="Md. Latiful Kabir" sub="Designed and built this app" />
          <L to="https://github.com/Saimon8420" name="GitHub" sub="See the code and other projects" />
        </section>
        <section>
          <h2 className="h3">More apps by me</h2>
          <L to="https://falah-dev.vercel.app/" name="Falah" sub="Prayer times" />
          <L to="https://hadith-explorer-bay.vercel.app/" name="Hadith Explorer" sub="Read and search hadith" />
          <L to="https://awqat-dev.vercel.app/" name="Awqat" sub="Prayer timetables" />
        </section>
      </div>
      <section>
        <h2 className="h3">Thank you to Al Quran Cloud</h2>
        <p className="rs-hint" style={{ maxWidth: '70ch' }}>The text, translations, tafsirs and recitations here come from their free, open API. Without their work, this app would not exist. May Allah reward them.</p>
        <div className="ab-2">
          <L to="https://alquran.cloud" name="Al Quran Cloud" sub="The project behind the API" />
          <L to="https://alquran.cloud/api" name="API reference" sub="For developers who want to build with it" />
          <L to="https://islamic.network" name="Islamic Network" sub="Runs the API and hosts the audio" />
          <L to="https://tanzil.net" name="Tanzil" sub="The verified Quran text" />
          <L to="https://everyayah.com" name="EveryAyah" sub="The recitations you download for offline" />
          <L to="https://github.com/DigitalKhatt" name="DigitalKhatt" sub="The IndoPak and Madinah fonts" />
          <L to="https://github.com/baalwi-heritage/font-turath-naskh" name="Turath Naskh" sub="Font by Ba Alawi Masters Heritage Trust" />
          <L to="https://alquran.cloud/contributors" name="Full credits" sub="Everyone the API itself thanks" />
        </div>
      </section>
      <section>
        <h2 className="h3">Translators and reciters</h2>
        <p className="rs-hint" style={{ maxWidth: '70ch' }}>Every translation, tafsir and recitation belongs to the person who made it. Their name is shown wherever their work appears.</p>
      </section>
    </div>
  )
}
