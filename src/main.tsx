import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/amiri-quran/400.css'
import '@fontsource/amiri/400.css'
import '@fontsource/amiri/700.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/700.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/manrope/800.css'
import '@fontsource/hind-siliguri/400.css'
import '@fontsource/hind-siliguri/600.css'
import '@fontsource/noto-serif-bengali/400.css'
import '@fontsource/noto-serif-bengali/500.css'
import '@fontsource/scheherazade-new/arabic-400.css'
import '@fontsource/noto-naskh-arabic/arabic-400.css'
import '@fontsource/scheherazade-new/arabic-700.css'
import '@fontsource/noto-naskh-arabic/arabic-700.css'
import '@fontsource/lateef/arabic-400.css'
import '@fontsource/lateef/arabic-700.css'
import '@fontsource/harmattan/arabic-700.css'
import '@fontsource/google-sans/arabic-400.css'
import '@fontsource/google-sans/arabic-700.css'
import '@fontsource/noto-sans-arabic/arabic-400.css'
import '@fontsource/noto-sans-arabic/arabic-700.css'
import '@fontsource/noto-kufi-arabic/arabic-400.css'
import '@fontsource/noto-kufi-arabic/arabic-700.css'
import '@fontsource/katibeh/arabic-400.css'
import './fonts.css'
import '@fontsource/harmattan/arabic-400.css'
import './styles.css'
import { registerSW } from 'virtual:pwa-register'
import App from './App'
import { initOffline } from './lib/offline'
// @ts-expect-error plain JS module
import { installTextures, bakeTextures } from './cards/engine.js'

// when a new version is deployed, switch to it by itself instead of needing a manual refresh
registerSW({ immediate: true })
initOffline()
installTextures()
bakeTextures()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
