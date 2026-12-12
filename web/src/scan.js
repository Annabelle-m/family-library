import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import wasm from 'zxing-wasm/reader/zxing_reader.wasm?url'

// le lecteur de barres est servi par l'application : pas besoin d'internet
prepareZXingModule({ overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? wasm : prefix + path) } })

// Lit les barres d'un livre sur la photo, ou renvoie '' s'il n'y en a pas de lisible
export async function scanBook(photo) {
  try {
    const found = await readBarcodes(photo, { formats: ['EAN13'], tryHarder: true })
    return found.map((r) => r.text).find((code) => /^97[89]\d{10}$/.test(code)) ?? ''
  } catch (e) {
    console.warn(e)
    return ''
  }
}
