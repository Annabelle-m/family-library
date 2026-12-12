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

// Revient à l'étape d'avant, à côté du bouton « Accueil »
export function Back({ onClick }) {
  return <button type="button" className="home back" onClick={onClick}>⬅️ Retour</button>
}

// La photo prise en ajoutant la personne, sinon son animal
export function Face({ reader }) {
  return reader.photo
    ? <img className="face" src={reader.photo} alt="" />
    : <span className="emoji">{reader.avatar}</span>
}
