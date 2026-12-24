/** Every card size. `ratio` and `layout` for the drawing live in engine.js, under the same id. */
export type Size = { id: string; name: string; for: string; px: [number, number] }
export type SizeGroup = { id: string; name: string; sizes: Size[] }

export const SIZE_GROUPS: SizeGroup[] = [
  {
    id: 'share', name: 'Share', sizes: [
      { id: 'r-sq', name: 'Square', for: '1:1', px: [2160, 2160] },
      { id: 'r-45', name: 'Portrait', for: '4:5', px: [2160, 2700] },
      { id: 'r-34', name: 'Tall', for: '3:4', px: [2160, 2880] },
      { id: 'r-st', name: 'Story', for: '9:16', px: [2160, 3840] },
      { id: 'r-23', name: 'Pinterest', for: '2:3', px: [2000, 3000] },
      { id: 'r-wide', name: 'Wide', for: '16:9', px: [2560, 1440] },
      { id: 'r-link', name: 'Link', for: '1.91:1', px: [2400, 1260] },
      { id: 'r-fb', name: 'FB cover', for: 'Banner', px: [2460, 1080] },
    ],
  },
  {
    id: 'wall', name: 'Wallpaper', sizes: [
      { id: 'r-phone', name: 'Phone', for: '9:19.5', px: [1440, 3120] },
      { id: 'r-tab', name: 'Tablet', for: '3:4', px: [2048, 2732] },
      { id: 'r-lap', name: 'Laptop', for: '16:10', px: [2880, 1800] },
      { id: 'r-desk', name: 'Desktop', for: '16:9', px: [3840, 2160] },
    ],
  },
  {
    id: 'print', name: 'Print', sizes: [
      { id: 'r-a4', name: 'A4', for: 'Upright', px: [2480, 3508] },
      { id: 'r-a4l', name: 'A4 wide', for: 'Sideways', px: [3508, 2480] },
      { id: 'r-57', name: '5 × 7 in', for: 'Card', px: [2100, 2940] },
      { id: 'r-46', name: '4 × 6 in', for: 'Photo', px: [2000, 3000] },
    ],
  },
]
export const SIZES = SIZE_GROUPS.flatMap((g) => g.sizes)

/** Phones refuse to draw pictures above about 16.7 million pixels, so the big version stops just under that. */
const MOST = 16_700_000
export function bigPx([w, h]: [number, number]): [number, number] {
  const k = Math.min(2, Math.sqrt(MOST / (w * h)))
  return [Math.floor(w * k), Math.floor(h * k)]
}
