import { BrowserRouter, Routes, Route } from 'react-router'
import { Shell } from '@/components/Shell'
import { Home } from '@/pages/Home'
import { SurahPage, JuzPage } from '@/pages/Reader'
import { MushafPage } from '@/pages/Mushaf'
import { Cards } from '@/pages/Cards'
import { SearchPage, MyQuran, NotFound } from '@/pages/Other'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Home />} />
          <Route path="surah/:n" element={<SurahPage />} />
          <Route path="juz/:n" element={<JuzPage />} />
          <Route path="page/:n" element={<MushafPage />} />
          <Route path="cards" element={<Cards />} />
          <Route path="search" element={<SearchPage />} />
          <Route path="my" element={<MyQuran />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
