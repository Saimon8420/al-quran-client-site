import { useEffect } from 'react'
import { SITE } from './quran'
/** Keep the tab title, description and canonical URL right as people move around the app. */
export function useSeo(title: string, description?: string) {
  useEffect(() => {
    document.title = title
    const set = (sel: string, attr: string, v: string) => document.querySelector(sel)?.setAttribute(attr, v)
    if (description) {
      set('meta[name="description"]', 'content', description)
      set('meta[property="og:description"]', 'content', description)
    }
    set('meta[property="og:title"]', 'content', title)
    const url = SITE + location.pathname.replace(/\/$/, '')
    set('link[rel="canonical"]', 'href', url || SITE)
    set('meta[property="og:url"]', 'content', url || SITE)
  }, [title, description])
}
