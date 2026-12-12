import { useCallback, useEffect, useState } from 'react'
import * as api from './api.js'
import { Borrow, Return } from './Counter.jsx'
import { Desk, Lock } from './Desk.jsx'
import { Gate } from './Gate.jsx'
import { BottomSlot, Title } from './ui.jsx'

export default function App() {
  const [data, setData] = useState(null)
  const [screen, setScreen] = useState('home')
  const [error, setError] = useState('')
  const [bottom, setBottom] = useState(null)
  const [closed, setClosed] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const next = await api.getState()
      setData(next)
      setClosed(false)
      setError('')
      return next
    } catch (e) {
      if (e.status === 401) return setClosed(true)
      setError('La bibliothèque est fermée. Appelle un grand !')
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [refresh])

  // revenir à l'accueil referme le bureau
  const home = () => {
    setScreen('home')
    refresh()
  }

  if (closed) return <Gate onOpen={refresh} />

  if (!data) {
    return (
      <main>
        <p>{error || 'La bibliothèque ouvre…'}</p>
        {error && <button className="small" onClick={refresh}>Réessayer</button>}
      </main>
    )
  }

  return (
    <BottomSlot.Provider value={bottom}>
      <main>
        {screen !== 'home' && <button className="home" onClick={home}>🏠 Accueil</button>}
        {error && <p className="error" role="alert">{error}</p>}

        {screen === 'home' && (
          <>
            <Title>Ma bibliothèque</Title>
            <div className="row">
              <button className="big-button huge yellow" onClick={() => setScreen('borrow')}>
                <span className="emoji">📖➡️</span>Emprunter
              </button>
              <button className="big-button huge blue" onClick={() => setScreen('return')}>
                <span className="emoji">➡️📚</span>Rendre
              </button>
            </div>
            <button className="big-button purple" onClick={() => setScreen('lock')}>Mon bureau</button>
          </>
        )}
        {screen === 'borrow' && <Borrow data={data} refresh={refresh} onHome={home} />}
        {screen === 'return' && <Return data={data} refresh={refresh} onHome={home} />}
        {screen === 'lock' && <Lock onOpen={() => setScreen('desk')} onHome={home} />}
        {screen === 'desk' && <Desk data={data} refresh={refresh} onHome={home} />}
        <div ref={setBottom} />
      </main>
    </BottomSlot.Provider>
  )
}
