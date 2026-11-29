import sharp from 'sharp'
import pngToIco from 'png-to-ico'
import { writeFileSync } from 'node:fs'

// Browsers can't switch an .ico between light and dark mode (only SVG can).
// Pick the colour that matches most of your visitors' browser theme:
//   '#123B37'  dark green  -> light browser themes (the website's default icon colour)
//   '#F3F1E5'  cream       -> dark browser themes  (what the website shows in dark mode)
const COLOR = '#F3F1E5'

// Exactly the same icon and viewBox as the website favicon, with no background tile
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="5 -8 110 110">
  <g fill="${COLOR}">
    <circle cx="60" cy="16" r="12.5"/>
    <path d="M6 38Q40 33 56 52L56 90Q40 68 11 73Q16 55 6 38Z"/>
    <path d="M114 38Q80 33 64 52L64 90Q80 68 109 73Q104 55 114 38Z"/>
  </g>
</svg>`

const sizes = [16, 32, 48]
const pngs = await Promise.all(
  sizes.map((s) =>
    sharp(Buffer.from(svg), { density: 512 })   // high density keeps the small sizes crisp
      .resize(s, s, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer()
  )
)

writeFileSync('public/favicon.ico', await pngToIco(pngs))
console.log(`public/favicon.ico created (${COLOR}, transparent background)`)