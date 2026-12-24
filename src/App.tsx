import { BrowserRouter, Routes, Route } from 'react-router'
import { Shell } from '@/components/Shell'
import { Home } from '@/pages/Home'
import { SurahPage, PartPage } from '@/pages/Reader'
import { MushafPage } from '@/pages/Mushaf'
import { Cards } from '@/pages/Cards'
import { Downloads } from '@/pages/Downloads'
import { AboutPage } from '@/pages/About'
import { SearchPage, NotFound } from '@/pages/Other'
import { MyQuran } from '@/pages/My'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Home />} />
          <Route path="surah/:n" element={<SurahPage />} />
          <Route path="juz/:n" element={<PartPage kind="juz" />} />
          <Route path="hizb/:n" element={<PartPage kind="hizb" />} />
          <Route path="manzil/:n" element={<PartPage kind="manzil" />} />
          <Route path="ruku/:n" element={<PartPage kind="ruku" />} />
          <Route path="page/:n" element={<MushafPage />} />
          <Route path="cards" element={<Cards />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="downloads" element={<Downloads />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="my" element={<MyQuran />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
