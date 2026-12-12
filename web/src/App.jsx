import { useCallback, useEffect, useState } from 'react'
import * as api from './api.js'

const longDate = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

// Lit la consigne à voix haute : utile pour une lectrice débutante
function say(text) {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const voice = new SpeechSynthesisUtterance(text)
  voice.lang = 'fr-FR'
  voice.rate = 0.85
  speechSynthesis.speak(voice)
}

function Title({ children }) {
  return (
    <h1>
      {children}
      <button className="speak" onClick={() => say(children)} aria-label="Écouter">
        🔊
      </button>
    </h1>
  )
}

function Book({ book, onClick, children }) {
  return (
    <button className="book" style={{ '--color': book.color }} onClick={onClick}>
      <span className="emoji">{book.emoji}</span>
      <span>{book.title}</span>
      {children}
    </button>
  )
}

export default function App() {
  const [data, setData] = useState(null)
  const [screen, setScreen] = useState('home')
  const [reader, setReader] = useState(null)
  const [book, setBook] = useState(null)
  const [stamped, setStamped] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setData(await api.getState())
      setError('')
    } catch {
      setError('La bibliothèque est fermée. Appelle un grand !')
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  const go = (next) => {
    setScreen(next)
    setError('')
  }

  const home = () => {
    setReader(null)
    setBook(null)
    setStamped(null)
    go('home')
    refresh()
  }

  // busy évite un double tapotement
  const act = async (action) => {
    if (busy) return
    setBusy(true)
    try {
      await action()
      await refresh()
    } catch (e) {
      await refresh()
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  if (!data) {
    return (
      <main>
        <p className="big">{error || 'La bibliothèque ouvre…'}</p>
        {error && <button className="choice" onClick={refresh}>Réessayer</button>}
      </main>
    )
  }

  const available = data.books.filter((b) => b.readerId === null)
  const borrowed = data.books.filter((b) => b.readerId !== null)
  const readerOf = (b) => data.readers.find((r) => r.id === b.readerId)

  return (
    <main>
      {screen !== 'home' && (
        <button className="home" onClick={home}>🏠 Accueil</button>
      )}
      {error && <p className="error">{error}</p>}

      {screen === 'home' && (
        <>
          <Title>Bonjour la libraire !</Title>
          <div className="row">
            <button className="choice" onClick={() => go('reader')}>
              <span className="emoji">📤</span>Je prête
            </button>
            <button className="choice" onClick={() => go('return')}>
              <span className="emoji">📥</span>On me rend
            </button>
          </div>
        </>
      )}

      {screen === 'reader' && (
        <>
          <Title>Qui veut un livre ?</Title>
          <div className="grid">
            {data.readers.map((r) => (
              <button
                key={r.id}
                className="card"
                style={{ '--color': r.color }}
                onClick={() => {
                  setReader(r)
                  go('book')
                }}
              >
                <span className="emoji">{r.avatar}</span>
                {r.name}
              </button>
            ))}
          </div>
        </>
      )}

      {screen === 'book' && (
        <>
          <Title>Quel livre ?</Title>
          {available.length === 0 && <p className="big">L’étagère est vide !</p>}
          <div className="grid">
            {available.map((b) => (
              <Book
                key={b.id}
                book={b}
                onClick={() => {
                  setBook(b)
                  go('stamp')
                }}
              />
            ))}
          </div>
        </>
      )}

      {screen === 'stamp' && (
        <>
          <Title>{stamped ? 'Bravo !' : 'Un coup de tampon !'}</Title>
          <div className="ticket">
            <span className="emoji">{book.emoji}</span>
            <strong>{book.title}</strong>
            <span>pour {reader.avatar} {reader.name}</span>
            {stamped && <span className="stamp">À rendre {longDate(stamped)}</span>}
          </div>
          {stamped ? (
            <button className="choice" onClick={home}>Fini</button>
          ) : (
            <button
              className="choice"
              disabled={busy}
              onClick={() => act(async () => setStamped((await api.lend(book.id, reader.id)).dueAt))}
            >
              <span className="emoji">🔖</span>Tamponner
            </button>
          )}
        </>
      )}

      {screen === 'return' && (
        <>
          <Title>Quel livre revient ?</Title>
          {borrowed.length === 0 && <p className="big">Tous les livres sont rangés 🎉</p>}
          <div className="grid">
            {borrowed.map((b) => (
              <Book
                key={b.id}
                book={b}
                onClick={() => {
                  setBook(b)
                  go('shelve')
                }}
              >
                <small>{readerOf(b)?.avatar} {readerOf(b)?.name}</small>
              </Book>
            ))}
          </div>
        </>
      )}

      {(screen === 'shelve' || screen === 'shelved') && (
        <>
          <Title>{screen === 'shelved' ? 'Bien rangé !' : 'Range le livre'}</Title>
          <div className="shelf">
            {available.map((b) => (
              <span key={b.id} className="spine" style={{ '--color': b.color }}>{b.emoji}</span>
            ))}
            {screen === 'shelve' && (
              <button
                className="spine gap"
                disabled={busy}
                aria-label="Ranger ici"
                onClick={() => act(async () => {
                  await api.giveBack(book.id)
                  setScreen('shelved')
                })}
              >
                ⬇️
              </button>
            )}
          </div>
          {screen === 'shelve' ? (
            <div className="ticket">
              <span className="emoji">{book.emoji}</span>
              <strong>{book.title}</strong>
              <span>Touche la place vide</span>
            </div>
          ) : (
            <button className="choice" onClick={home}>Fini</button>
          )}
        </>
      )}
    </main>
  )
}
