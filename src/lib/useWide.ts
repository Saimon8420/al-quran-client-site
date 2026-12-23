import { useSyncExternalStore } from 'react'

/** Wide enough for a side panel next to the text. */
const mq = window.matchMedia('(min-width: 1101px)')
export const useWide = () =>
  useSyncExternalStore(
    (f) => (mq.addEventListener('change', f), () => mq.removeEventListener('change', f)),
    () => mq.matches,
  )
