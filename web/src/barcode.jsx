// Dessin d'un code-barres EAN-13 (13 chiffres), comme sur les cartes de lecteur
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL']
const invert = (bits) => [...bits].map((b) => (b === '1' ? '0' : '1')).join('')

function bars(code) {
  const d = [...code].map(Number)
  const left = d.slice(1, 7).map((n, i) => (PARITY[d[0]][i] === 'L' ? L[n] : [...invert(L[n])].reverse().join('')))
  const right = d.slice(7).map((n) => invert(L[n]))
  return `101${left.join('')}01010${right.join('')}101`
}

// Un numéro tout neuf pour une personne qui n'a pas encore de carte
export function newCode() {
  const digits = `200${String(Math.floor(Math.random() * 1e9)).padStart(9, '0')}`
  const sum = [...digits].reduce((total, n, i) => total + Number(n) * (i % 2 ? 3 : 1), 0)
  return digits + ((10 - (sum % 10)) % 10)
}

export function Barcode({ code }) {
  return (
    <span className="barcode">
      {code.length === 13 && (
        <svg viewBox="0 0 95 30" preserveAspectRatio="none" aria-hidden="true">
          {[...bars(code)].map((bit, i) => bit === '1' && <rect key={i} x={i} width="1.02" height="30" />)}
        </svg>
      )}
      <span>{spaced(code)}</span>
    </span>
  )
}

// Comme sous les barres d'un livre : 9 782070 612758
export const spaced = (code) => [code.slice(0, 1), code.slice(1, 7), code.slice(7)].filter(Boolean).join(' ')
export const onlyDigits = (text, max) => text.replace(/\D/g, '').slice(0, max)
