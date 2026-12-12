import { createContext, useContext } from 'react'
import { createPortal } from 'react-dom'

export const longDate = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

// Lit la consigne à voix haute : utile pour une lectrice débutante
function say(text) {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const voice = new SpeechSynthesisUtterance(text)
  voice.lang = 'fr-FR'
  voice.rate = 0.85
  speechSynthesis.speak(voice)
}

export function Title({ children }) {
  return (
    <h1>
      {children}
      <button className="speak" onClick={() => say(children)} aria-label="Écouter">🔊</button>
    </h1>
  )
}

export function Cover({ book }) {
  return (
    <span className="cover" style={{ '--color': book.color }}>
      {book.photo ? <img src={book.photo} alt="" /> : book.emoji}
    </span>
  )
}

// Emplacement, en bas de page, du second bouton « Retour »
export const BottomSlot = createContext(null)

// Revient à l'étape d'avant : le même bouton en haut à gauche et en bas
export function Back({ onClick }) {
  const bottom = useContext(BottomSlot)
  return (
    <>
      <button type="button" className="home back" onClick={onClick}>⬅️ Retour</button>
      {bottom && createPortal(<button type="button" className="small no-print" onClick={onClick}>⬅️ Retour</button>, bottom)}
    </>
  )
}

// La photo prise en ajoutant la personne, sinon son animal
export function Face({ reader }) {
  return reader.photo
    ? <img className="face" src={reader.photo} alt="" />
    : <span className="emoji">{reader.avatar}</span>
}

// La fête après une action réussie
export function Popup({ emoji, title, text, onClose }) {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={title}>
      {['🎉', '⭐', '🎈', '✨', '🌈', '🎊', '⭐', '🎈'].map((e, i) => (
        <span key={i} className="confetti" style={{ left: `${6 + i * 12}%`, animationDelay: `${i * 0.2}s` }} aria-hidden="true">{e}</span>
      ))}
      <div className="popup">
        <span className="emoji">{emoji}</span>
        <h2>{title}</h2>
        <p>{text}</p>
        <button type="button" className="big-button green" onClick={onClose}>👍 Super</button>
      </div>
    </div>
  )
}

// Pendant que l'IA ou la BnF réfléchit
export function Reading() {
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="Je lis">
      <div className="popup" role="status">
        <span className="emoji thinking" aria-hidden="true">🤔</span>
        <h2>Je lis…</h2>
        <span className="dots" aria-hidden="true"><i /><i /><i /></span>
      </div>
    </div>
  )
}
