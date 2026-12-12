import { useRef, useState } from 'react'
import * as api from './api.js'
import { CodeInput } from './Scan.jsx'
import { Cover, Title, longDate } from './ui.jsx'

const CARD = 'CARTE-'

function Steps({ current }) {
  return (
    <ol className="steps">
      {['🪪 La carte', '📖 Le livre', '✅ Fini'].map((label, i) => (
        <li key={label} className={i === current ? 'now' : i < current ? 'past' : ''}>{label}</li>
      ))}
    </ol>
  )
}

export function Borrow({ data, refresh, onHome }) {
  const [reader, setReader] = useState(null)
  const [loan, setLoan] = useState(null)
  const [error, setError] = useState('')
  const busy = useRef(false)

  const readCard = (code) => {
    const found = data.readers.find((r) => String(r.id) === code.replace(CARD, ''))
    setReader(found ?? null)
    setError(found ? '' : 'Je ne connais pas cette carte')
  }

  const readBook = async (code) => {
    if (code.startsWith(CARD)) return setError('Ça, c’est une carte. Montre un livre !')
    if (busy.current) return
    busy.current = true
    try {
      const { bookId, dueAt } = await api.lend(code, reader.id)
      const next = await refresh()
      setLoan({ book: next.books.find((b) => b.id === bookId), dueAt })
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
      {!reader && <Title>Montre ta carte</Title>}
      {reader && !loan && <Title>Montre le livre</Title>}
      {loan && <Title>Bonne lecture !</Title>}
      {error && <p className="error" role="alert">{error}</p>}

      {reader && (
        <p className="who" style={{ '--color': reader.color }}>{reader.avatar} {reader.name}</p>
      )}
      {!reader && <CodeInput key="card" onCode={readCard} />}
      {reader && !loan && <CodeInput key="book" onCode={readBook} />}
      {loan && (
        <div className="ticket">
          <Cover book={loan.book} />
          <strong>{loan.book.title}</strong>
          <span className="stamp">À rendre {longDate(loan.dueAt)}</span>
          <button className="big-button green" onClick={onHome}>👍 Fini</button>
        </div>
      )}
    </>
  )
}

export function Return({ refresh, onHome }) {
  const [book, setBook] = useState(null)
  const [error, setError] = useState('')
  const busy = useRef(false)

  const readBook = async (code) => {
    if (busy.current) return
    busy.current = true
    try {
      const { bookId } = await api.giveBack(code)
      const next = await refresh()
      setBook(next.books.find((b) => b.id === bookId))
      setError('')
    } catch (e) {
      setError(e.message)
    } finally {
      busy.current = false
    }
  }

  return (
    <>
      <Title>{book ? 'Merci !' : 'Montre le livre'}</Title>
      {error && <p className="error" role="alert">{error}</p>}
      {book ? (
        <div className="ticket">
          <Cover book={book} />
          <strong>{book.title}</strong>
          <span>est rentré à la bibliothèque 🎉</span>
          <button className="big-button green" onClick={onHome}>👍 Fini</button>
        </div>
      ) : (
        <CodeInput onCode={readBook} />
      )}
    </>
  )
}
