import { useRef, useState } from 'react'
import * as api from './api.js'
import { spaced } from './barcode.jsx'
import { PhotoButton, shrink } from './Photo.jsx'
import { Back, Cover, Face, Popup, Title, longDate } from './ui.jsx'

const person = (r) => (
  <>
    <Face reader={r} />
    <strong>{r.name}</strong>
  </>
)
const volume = (b) => (
  <>
    <Cover book={b} />
    <strong>{b.title}</strong>
  </>
)

function Keypad({ onDone }) {
  const [value, setValue] = useState('')
  const add = (n) => setValue((v) => (v + n).slice(0, 20))

  return (
    <div className="keypad">
      <output aria-label="Numéro écrit">{spaced(value) || '…'}</output>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
        <button key={n} onClick={() => add(n)}>{n}</button>
      ))}
      <button onClick={() => setValue((v) => v.slice(0, -1))} aria-label="Effacer">⌫</button>
      <button onClick={() => add(0)}>0</button>
      <button className="ok" disabled={!value} onClick={() => { onDone(value); setValue('') }} aria-label="Valider">✔</button>
    </div>
  )
}

// Photo → l'IA propose → on confirme. Sinon on touche la bonne image.
function Identify({ kind, list, render, question, onFound, onBack }) {
  const [typing, setTyping] = useState(false)
  const [guess, setGuess] = useState(null)
  const [looking, setLooking] = useState(false)
  const [message, setMessage] = useState('')

  const look = async (file) => {
    setLooking(true)
    setMessage('')
    try {
      const { id } = await api.recognize(kind, await shrink(file, 1024))
      const found = list.find((item) => item.id === id)
      setGuess(found ?? null)
      if (!found) setMessage('Je n’ai pas reconnu. Recommence, ou touche la bonne image.')
    } catch (e) {
      setMessage(`${e.message}. Touche la bonne image.`)
    } finally {
      setLooking(false)
    }
  }

  // une seule flèche : elle annule la dernière chose faite
  const back = guess ? () => setGuess(null) : typing ? () => { setTyping(false); setMessage('') } : onBack

  if (looking) {
    return (
      <>
        <Back onClick={onBack} />
        <p className="emoji" role="status">👀 Je regarde…</p>
      </>
    )
  }

  if (guess) {
    return (
      <div className="ticket">
        <Back onClick={back} />
        <h2>{question}</h2>
        {render(guess)}
        <div className="row">
          <button className="big-button green" onClick={() => onFound(guess)}>✔ Oui</button>
          <button className="big-button red" onClick={() => setGuess(null)}>✖ Non</button>
        </div>
      </div>
    )
  }

  return (
    <>
      <Back onClick={back} />
      <PhotoButton shape={kind === 'reader' ? 'card' : 'book'} label="Prendre une photo" onPhoto={look} />
      {!typing && (
        <button className="small" onClick={() => setTyping(true)}>⌨️ Écrire le code-barres</button>
      )}
      {typing && (
        <Keypad
          onDone={(code) => {
            const found = list.find((item) => (kind === 'reader' ? item.code : item.isbn) === code)
            setGuess(found ?? null)
            setMessage(found ? '' : 'Je ne connais pas ce code. Recommence !')
          }}
        />
      )}
      {message && <p className="error" role="alert">{message}</p>}
      {list.length > 0 && <p className="or">ou touche</p>}
      <div className="grid choices">
        {list.map((item) => (
          <button key={item.id} className="item" onClick={() => onFound(item)}>{render(item)}</button>
        ))}
      </div>
    </>
  )
}

function Steps({ current, labels = ['🙂 Qui ?', '📖 Quel livre ?', '✅ Fini'] }) {
  return (
    <ol className="steps">
      {labels.map((label, i) => (
        <li key={label} className={i === current ? 'now' : i < current ? 'past' : ''}>{label}</li>
      ))}
    </ol>
  )
}

export function Borrow({ data, refresh, onHome }) {
  const [reader, setReader] = useState(null)
  const [loan, setLoan] = useState(null)
  const [error, setError] = useState('')
  const [party, setParty] = useState(false)
  const busy = useRef(false)

  const borrow = async (book) => {
    if (busy.current) return
    busy.current = true
    try {
      const { dueAt } = await api.lend(book.id, reader.id)
      await refresh()
      setLoan({ book, dueAt })
      setParty(true)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      busy.current = false
    }
  }

  return (
    <>
      <Steps current={loan ? 2 : reader ? 1 : 0} />
      <Title>{loan ? 'Bonne lecture !' : reader ? 'Montre le livre' : 'Montre ta carte'}</Title>
      {error && <p className="error" role="alert">{error}</p>}
      {reader && <p className="who" style={{ '--color': reader.color }}>{reader.avatar} {reader.name}</p>}

      {!reader && (
        <Identify key="reader" kind="reader" list={data.readers} render={person} question="C’est toi ?" onFound={setReader} onBack={onHome} />
      )}
      {reader && !loan && (
        <Identify key="book" kind="book" list={data.books.filter((b) => b.readerId === null)} render={volume}
          question="C’est ce livre ?" onFound={borrow}
          onBack={() => { setReader(null); setError('') }} />
      )}
      {party && (
        <Popup emoji="📖" title="Bonne lecture !" text={`${reader.name}, tu empruntes « ${loan.book.title} ».`} onClose={() => setParty(false)} />
      )}
      {loan && (
        <div className="ticket">
          <Back onClick={onHome} />
          {volume(loan.book)}
          <span className="stamp">À rendre {longDate(loan.dueAt)}</span>
          <button className="big-button green" onClick={onHome}>👍 Fini</button>
        </div>
      )}
    </>
  )
}

// Pour rendre : d'abord la personne, puis on touche le livre qu'elle rapporte
export function Return({ data, refresh, onHome }) {
  const [reader, setReader] = useState(null)
  const [book, setBook] = useState(null)
  const [error, setError] = useState('')
  const [party, setParty] = useState(false)
  const busy = useRef(false)
  const borrowed = data.books.filter((b) => b.readerId !== null)
  const mine = borrowed.filter((b) => b.readerId === reader?.id)

  const giveBack = async (found) => {
    if (busy.current) return
    busy.current = true
    try {
      await api.giveBack(found.id)
      await refresh()
      setBook(found)
      setParty(true)
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      busy.current = false
    }
  }

  return (
    <>
      <Steps current={book ? 2 : reader ? 1 : 0} />
      <Title>{book ? 'Merci !' : reader ? 'Touche ton livre' : 'Montre ta carte'}</Title>
      {error && <p className="error" role="alert">{error}</p>}
      {reader && <p className="who" style={{ '--color': reader.color }}>{reader.avatar} {reader.name}</p>}

      {!reader && borrowed.length === 0 && (
        <>
          <Back onClick={onHome} />
          <p>Tous les livres sont rangés 🎉</p>
        </>
      )}
      {!reader && borrowed.length > 0 && (
        <Identify kind="reader" list={data.readers} render={person} question="C’est toi ?" onFound={setReader} onBack={onHome} />
      )}
      {reader && !book && (
        <>
          <Back onClick={() => { setReader(null); setError('') }} />
          {mine.length === 0 && <p>Tu n’as pas de livre à rendre 🙂</p>}
          <div className="grid choices">
            {mine.map((b) => (
              <button key={b.id} className="item" onClick={() => giveBack(b)}>{volume(b)}</button>
            ))}
          </div>
        </>
      )}
      {party && (
        <Popup emoji="🌟" title="Merci !" text={`« ${book.title} » est de retour. Un autre enfant peut le lire.`} onClose={() => setParty(false)} />
      )}
      {book && (
        <div className="ticket">
          <Back onClick={onHome} />
          {volume(book)}
          <span>est rentré à la bibliothèque 🎉</span>
          <button className="big-button green" onClick={onHome}>👍 Fini</button>
        </div>
      )}
    </>
  )
}
