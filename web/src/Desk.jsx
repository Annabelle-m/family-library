import { useState } from 'react'
import { flushSync } from 'react-dom'
import * as api from './api.js'
import { PhotoButton, shrink } from './Photo.jsx'
import { Back, Cover, Face, Popup, Title, longDate, Reading } from './ui.jsx'
import { scanBook } from './scan.js'
import { Barcode, newCode, onlyDigits, spaced } from './barcode.jsx'

// photo du code-barres masquée pour le moment : passer à true pour la remettre
const BARCODE_PHOTO = false

const PICTURES = ['🐱', '🐶', '🦄', '⭐', '🌈', '🍓', '🚀', '🌸', '🐠', '🦋', '🍦', '⚽']
const BOOK_EMOJIS = ['📘', '🐱', '🐉', '🌙', '🚀', '🌳', '🎂', '🦄', '🐠', '👑', '🦖', '⚽']
const AVATARS = [
  // la famille d'abord : mamie, papi, maman, papa, les enfants, bébé
  '👵', '👴', '👩', '👨', '👧', '👦', '👶', '👸', '🤴', '🧚',
  '🐰', '🐻', '🦊', '🐢', '🐼', '🦁', '🐸', '🦄', '🐵', '🐧',
  '🐱', '🐶', '🐯', '🐨', '🐷', '🐮', '🐘', '🦒', '🦋', '🐬',
]
const COLORS = ['#e8604c', '#4a5fc1', '#3a9d5d', '#d9477a', '#2f8f83', '#e39b2d', '#8e6ad8', '#2b8fc4']
const pick = (list, value) => COLORS[list.indexOf(value) % COLORS.length] ?? COLORS[0]

// Efface la dernière image choisie
const erase = (value) => [...value].slice(0, -1).join('')

function PictureChoice({ value, onChange }) {
  const chosen = [...value]
  return (
    <>
      <p className="slots" aria-label="Images choisies">
        {[0, 1, 2].map((i) => <span key={i}>{chosen[i]}</span>)}
      </p>
      <div className="pictures">
        {PICTURES.map((p) => (
          <button type="button" key={p} onClick={() => onChange(chosen.length >= 3 ? p : value + p)}>{p}</button>
        ))}
      </div>
    </>
  )
}

export function Lock({ onOpen, onHome }) {
  const [kind, setKind] = useState('pictures')
  const [pictures, setPictures] = useState('')
  const [word, setWord] = useState('')
  const [error, setError] = useState('')

  const tryOpen = async (value) => {
    try {
      await api.login(kind, value)
      onOpen()
    } catch (e) {
      setError(e.message)
      setPictures('')
      setWord('')
    }
  }

  return (
    <>
      <Back onClick={kind === 'pictures' && pictures ? () => setPictures(erase(pictures)) : onHome} />
      <Title>Ton secret ?</Title>
      <div className="tabs">
        <button className={kind === 'pictures' ? 'on' : ''} onClick={() => setKind('pictures')}>🖼️ 3 images</button>
        <button className={kind === 'word' ? 'on' : ''} onClick={() => setKind('word')}>✏️ J’écris</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {kind === 'pictures' ? (
        <PictureChoice
          value={pictures}
          onChange={(value) => {
            setPictures(value)
            setError('')
            if ([...value].length === 3) tryOpen(value)
          }}
        />
      ) : (
        <form className="column" onSubmit={(e) => { e.preventDefault(); tryOpen(word) }}>
          <input type="password" value={word} onChange={(e) => setWord(e.target.value)} aria-label="Mot secret" autoFocus />
          <button className="big-button green">🔓 Ouvrir</button>
        </form>
      )}
    </>
  )
}

function Choices({ list, value, onChange }) {
  return (
    <div className="pictures">
      {list.map((e) => (
        <button type="button" key={e} className={e === value ? 'on' : ''} aria-pressed={e === value} onClick={() => onChange(e)}>{e}</button>
      ))}
    </div>
  )
}

function Confirm({ onYes, onNo }) {
  return (
    <div className="column" role="alertdialog" aria-label="Tu veux supprimer ?">
      <strong>Tu veux supprimer ?</strong>
      <div className="row">
        <button type="button" className="small green" onClick={onYes}>✔ Oui</button>
        <button type="button" className="small red" onClick={onNo}>✖ Non</button>
      </div>
    </div>
  )
}

// Ajouter ou modifier
function Form({ title, onSave, onClose, ready, className = '', children }) {
  const [error, setError] = useState('')

  const save = async (e) => {
    e.preventDefault()
    try {
      await onSave()
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className={`column panel ${className}`} onSubmit={save}>
      <Back onClick={onClose} />
      <h2>{title}</h2>
      {children}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="small green" disabled={!ready}>✔ Enregistrer</button>
    </form>
  )
}

function BookForm({ book, onClose, onAdded }) {
  const [form, setForm] = useState(book ?? { title: '', emoji: '📘', photo: null })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (changes) => setForm((f) => ({ ...f, ...changes }))

  // la photo devient la couverture, et l'IA propose le titre
  const addPhoto = async (file) => {
    setMessage('')
    setBusy(true)
    try {
      const small = await shrink(file, 700)
      set({ photo: small })
      // si le code-barres est visible sur la photo, ses barres sont plus sûres que l'IA
      const scanned = await scanBook(file)
      const read = await api.recognize('cover', await shrink(file, 1024))
      const { title } = read
      const isbn = scanned || read.isbn
      if (title) set({ title })
      if (scanned || (isbn && !form.isbn)) set({ isbn })
      // le code-barres est au dos : on le demande s'il manque encore
      const back = !BARCODE_PHOTO || isbn || form.isbn ? '' : ' Retourne le livre et prends le code-barres en photo !'
      setMessage((title ? 'Est-ce le bon titre ?' : 'Je n’arrive pas à lire. Écris le titre !') + back)
    } catch (e) {
      setMessage(`${e.message}. Écris le titre !`)
    } finally {
      setBusy(false)
    }
  }

  // le code-barres suffit à la BnF pour donner le titre
  const search = async (code) => {
    setMessage('')
    setBusy(true)
    try {
      const { title, photo } = await api.findIsbn(code)
      if (title) set({ title })
      // sa propre photo de couverture passe avant celle de la BnF
      setForm((f) => (f.photo || !photo ? f : { ...f, photo }))
      setMessage(photo && !form.photo ? 'Couverture trouvée à la BnF. Est-ce le bon livre ?' : 'Est-ce le bon titre ?')
    } catch (e) {
      // la BnF ne sait pas : l'IA prend le relais avec la photo de la couverture
      setMessage(form.photo
        ? `${e.message}. Vérifie le titre lu sur la couverture !`
        : `${e.message}. Prends la couverture en photo, je lirai le titre !`)
    } finally {
      setBusy(false)
    }
  }

  // photo du code-barres seul : la couverture ne change pas
  const readBarcode = async (file) => {
    setMessage('')
    setBusy(true)
    try {
      // d'abord les barres, lues par la tablette ; sinon l'IA lit les chiffres
      const scanned = await scanBook(file)
      if (scanned) {
        set({ isbn: scanned })
        await search(scanned)
        return
      }
      const { isbn, title } = await api.recognize('isbn', await shrink(file, 1400))
      // titre lu sur la photo, gardé si la BnF ne connaît pas le livre
      if (title && !form.title.trim()) set({ title })
      if (!isbn) return setMessage('Je n’arrive pas à lire. Écris les chiffres !')
      set({ isbn })
      await search(isbn)
    } catch (e) {
      setMessage(`${e.message}. Écris les chiffres !`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Form
      title={book ? 'Modifier le livre' : 'Nouveau livre'}
      className="book-form"
      ready={form.title.trim()}
      onSave={async () => {
        await api.saveBook({ ...form, color: pick(BOOK_EMOJIS, form.emoji) })
        if (!book) onAdded({ emoji: '📚', title: 'Nouveau livre !', text: `« ${form.title.trim()} » est rangé dans ta bibliothèque.` })
      }}
      onClose={onClose}
    >
      {busy && <Reading />}
      {/* à gauche les photos, à droite ce qui a été trouvé */}
      <div className="book-steps">
        <section className="book-step">
          <h3>1. Prends une photo</h3>
          <div className="photo-row">
            <PhotoButton shape="book" label="Couverture" onPhoto={addPhoto} />
            {BARCODE_PHOTO && <PhotoButton shape="barcode" label="Code-barres" onPhoto={readBarcode} />}
          </div>
          {form.photo ? <Cover book={form} /> : <p className="cover-slot">La couverture s’affichera ici</p>}
        </section>
        <section className="book-step">
          <h3>2. Vérifie</h3>
          {message && <p role="status">{message}</p>}
          <label>Le titre
            <input maxLength={150} value={form.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label>Le code-barres du livre
            <input inputMode="numeric" value={spaced(form.isbn ?? '')} onChange={(e) => set({ isbn: onlyDigits(e.target.value, 13) })} />
          </label>
          <button type="button" className="small" disabled={(form.isbn ?? '').length < 10} onClick={() => search(form.isbn)}>🔎 Chercher le titre</button>
          {!form.photo && <Choices list={BOOK_EMOJIS} value={form.emoji} onChange={(emoji) => set({ emoji })} />}
        </section>
      </div>
    </Form>
  )
}

function ReaderForm({ reader, onClose, onAdded }) {
  const [name, setName] = useState(reader?.name ?? '')
  const [avatar, setAvatar] = useState(reader?.avatar ?? AVATARS[0])
  const [code, setCode] = useState(reader?.code ?? '')
  const [photo, setPhoto] = useState(reader?.photo ?? null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  // photo de la carte ou d'un papier : l'IA lit, on peut corriger
  const readName = async (file) => {
    setMessage('')
    setBusy(true)
    try {
      setPhoto(await shrink(file, 600))
      const { name: read, code: barcode } = await api.recognize('name', await shrink(file, 1400))
      if (read) setName(read)
      if (barcode) setCode(barcode)
      setMessage(read ? 'Est-ce juste ?' : 'Je n’arrive pas à lire. Écris le prénom !')
    } catch (e) {
      setMessage(`${e.message}. Écris le prénom !`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Form
      title={reader ? 'Modifier' : 'Nouvelle personne'}
      ready={name.trim()}
      onSave={async () => {
        await api.saveReader({ id: reader?.id, name, photo, code: code || newCode(), avatar, color: pick(AVATARS, avatar) })
        if (!reader) onAdded({ emoji: '🤗', title: 'Bienvenue !', text: `${name.trim()} a maintenant sa carte de lecteur.` })
      }}
      onClose={onClose}
    >
      {busy && <Reading />}
      <PhotoButton shape="card" label="Photo de la carte" onPhoto={readName} />
      {message && <p role="status">{message}</p>}
      {photo && <Face reader={{ photo }} />}
      <label>Son prénom
        <input maxLength={50} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>Le code-barres de sa carte
        <input inputMode="numeric" value={spaced(code)} onChange={(e) => setCode(onlyDigits(e.target.value, 20))} />
      </label>
      {!photo && <Choices list={AVATARS} value={avatar} onChange={setAvatar} />}
    </Form>
  )
}

// Le prénom en gros : c'est lui que l'IA lit sur la carte
function Card({ reader }) {
  return (
    <div className="member-card" style={{ '--color': reader.color }}>
      <Face reader={reader} />
      <strong>{reader.name}</strong>
      {reader.code && <Barcode code={reader.code} />}
    </div>
  )
}

// La fiche d'un livre ou d'une personne : l'image et les informations, rien d'autre
function Sheet({ onDelete, onEdit, onClose, children }) {
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')

  const remove = async () => {
    try {
      await onDelete()
      onClose()
    } catch (e) {
      setError(e.message)
      setAsking(false)
    }
  }

  return (
    <div className="column panel">
      <Back onClick={onClose} />
      {children}
      {error && <p className="error" role="alert">{error}</p>}
      {asking ? (
        <Confirm onYes={remove} onNo={() => setAsking(false)} />
      ) : (
        <>
          <div className="row">
            <button className="round" onClick={onEdit} aria-label="Modifier">✏️</button>
            <button className="round" onClick={() => setAsking(true)} aria-label="Supprimer">🗑️</button>
          </div>
        </>
      )}
    </div>
  )
}

// Le nouveau secret se donne deux fois, pour être sûre de s'en souvenir
function SecretForm({ onHome }) {
  const [first, setFirst] = useState('')
  const [value, setValue] = useState('')
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)
  const ready = [...value].length === 3

  const restart = () => {
    setFirst('')
    setValue('')
  }

  // annule la dernière image, puis la première étape, puis quitte le bureau
  const back = value ? () => setValue(erase(value)) : first ? restart : onHome

  const submit = async (e) => {
    e.preventDefault()
    if (!first) {
      setFirst(value)
      setValue('')
      setMessage('')
      return
    }
    if (value !== first) {
      setMessage('Ce n’est pas pareil. Recommence !')
      return restart()
    }
    try {
      await api.saveSecret('pictures', value)
      setMessage('')
      setDone(true)
      restart()
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <form className="column panel secret-form" onSubmit={submit}>
      <Back onClick={back} />
      <p><strong>{first ? '2. Encore une fois' : '1. Mes 3 nouvelles images'}</strong></p>
      <PictureChoice value={value} onChange={setValue} />
      <button className="small green" disabled={!ready}>{first ? '✔ Enregistrer' : 'Suivant ➡️'}</button>
      {message && <p role="status">{message}</p>}
      {done && <Popup emoji="🥳" title="Bravo !" text="Ton nouveau secret est enregistré 🤫" onClose={() => setDone(false)} />}
    </form>
  )
}

export function Desk({ data, refresh, onHome }) {
  const [tab, setTab] = useState('books')
  const [editing, setEditing] = useState(null) // { item } pendant une saisie

  const [viewing, setViewing] = useState(null) // le livre ou la personne regardée
  const list = tab === 'books' ? data.books : tab === 'readers' ? data.readers : []
  const seen = list.find((item) => item.id === viewing)

  const [party, setParty] = useState(null) // la pop-up après un ajout
  const [only, setOnly] = useState(null) // la seule carte à imprimer

  // l'écran doit être à jour avant d'ouvrir la fenêtre d'impression
  const print = (id) => {
    flushSync(() => setOnly(id))
    window.print()
  }

  const close = () => {
    setEditing(null)
    refresh()
  }

  if (editing) {
    return tab === 'books'
      ? <BookForm book={editing.item} onClose={close} onAdded={setParty} />
      : <ReaderForm reader={editing.item} onClose={close} onAdded={setParty} />
  }

  if (seen) {
    const isBook = tab === 'books'
    const who = isBook && data.readers.find((r) => r.id === seen.readerId)
    const books = data.books.filter((b) => b.readerId === seen.id)
    return (
      <Sheet
        key={`${tab}-${seen.id}`}
        onDelete={() => (isBook ? api.deleteBook(seen.id) : api.deleteReader(seen.id))}
        onEdit={() => setEditing({ item: seen })}
        onClose={() => { setViewing(null); refresh() }}
      >
        {isBook ? (
          <>
            <span className="big-cover"><Cover book={seen} /></span>
            <h2>{seen.title}</h2>
            <p>{who ? `📖 Chez ${who.name}, jusqu’au ${longDate(seen.dueAt)}` : '✅ À la bibliothèque'}</p>
          </>
        ) : (
          <>
            <Card reader={seen} />
            {!seen.code && <p>Pas encore de code-barres : touche le crayon.</p>}
            {books.length === 0 && <p>📚 Aucun livre emprunté</p>}
            {books.map((b) => <p key={b.id}>📖 {b.title}, jusqu’au {longDate(b.dueAt)}</p>)}
          </>
        )}
      </Sheet>
    )
  }

  return (
    <>
      {party && <Popup {...party} onClose={() => setParty(null)} />}
      {tab !== 'secret' && <Back onClick={onHome} />}
      <div className="tabs">
        {[['books', '📚 Mes livres'], ['readers', '🧑‍🤝‍🧑 Les gens'], ['cards', '🪪 Les cartes'], ['secret', '🤫 Mon secret']].map(([key, label]) => (
          <button key={key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === 'books' && (
        <div className="grid">
          <button className="item add" onClick={() => setEditing({})}><span className="emoji">➕</span>Ajouter un livre</button>
          {data.books.map((b) => {
            const who = data.readers.find((r) => r.id === b.readerId)
            return (
              <button key={b.id} className="item" onClick={() => setViewing(b.id)}>
                <Cover book={b} />
                <strong>{b.title}</strong>
                <small>{who ? `${who.avatar} ${who.name}, jusqu’au ${longDate(b.dueAt)}` : '✅ Ici'}</small>
              </button>
            )
          })}
        </div>
      )}

      {tab === 'readers' && (
        <div className="grid">
          <button className="item add" onClick={() => setEditing({})}><span className="emoji">➕</span>Ajouter</button>
          {data.readers.map((r) => (
            <button key={r.id} className="item" onClick={() => setViewing(r.id)}>
              <Face reader={r} />
              <strong>{r.name}</strong>
              {r.code && <Barcode code={r.code} />}
            </button>
          ))}
        </div>
      )}

      {tab === 'cards' && (
        <>
          <button className="small no-print" onClick={() => print(null)}>🖨️ Imprimer toutes les cartes</button>
          <div className="grid cards">
            {data.readers.map((r) => (
              <div key={r.id} className={only && only !== r.id ? 'column no-print' : 'column'}>
                <Card reader={r} />
                <button className="small no-print" onClick={() => print(r.id)} aria-label={`Imprimer la carte de ${r.name}`}>🖨️ Imprimer</button>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'secret' && <SecretForm onHome={onHome} />}
    </>
  )
}
