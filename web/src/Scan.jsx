import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader } from '@zxing/browser'

// Une photo trop grande est mal lue : on la réduit d'abord
export async function shrink(file, size) {
  const image = await createImageBitmap(file)
  const ratio = Math.min(1, size / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * ratio)
  canvas.height = Math.round(image.height * ratio)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

function Camera({ onCode, onFail }) {
  const video = useRef(null)

  useEffect(() => {
    let done = false
    let controls
    // petit délai : en développement React lance l'effet deux fois,
    // et deux caméras sur la même vidéo se coupent l'une l'autre
    const timer = setTimeout(() => {
      new BrowserMultiFormatReader()
        .decodeFromConstraints({ video: { facingMode: 'environment' } }, video.current, (result) => {
          if (result && !done) {
            done = true
            onCode(result.getText())
          }
        })
        .then((c) => (done ? c.stop() : (controls = c)))
        .catch(() => !done && onFail())
    })
    return () => {
      done = true
      clearTimeout(timer)
      controls?.stop()
    }
    // la caméra ne démarre qu'une fois
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return <video ref={video} className="camera" muted playsInline />
}

export function Scanner({ onCode }) {
  const [mode, setMode] = useState('off') // off | live | photo
  const [message, setMessage] = useState('')

  // caméra en direct seulement si le navigateur l'autorise (https)
  const start = () => {
    setMessage('')
    setMode(navigator.mediaDevices?.getUserMedia ? 'live' : 'photo')
  }

  const readPhoto = async (event) => {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    try {
      const canvas = await shrink(file, 1400)
      onCode(new BrowserMultiFormatReader().decodeFromCanvas(canvas).getText())
    } catch {
      setMessage('Je ne vois pas le code. Essaie encore !')
    }
  }

  return (
    <div className="scanner">
      {mode === 'off' && (
        <button type="button" className="big-button yellow" onClick={start}>
          <span className="emoji">📷</span>Scanner
        </button>
      )}
      {mode === 'live' && <Camera onCode={(c) => { setMode('off'); onCode(c) }} onFail={() => setMode('photo')} />}
      {mode === 'photo' && (
        <label className="big-button yellow">
          <span className="emoji">📸</span>Photo du code
          <input type="file" accept="image/*" capture="environment" onChange={readPhoto} hidden />
        </label>
      )}
      {message && <p className="error" role="alert">{message}</p>}
    </div>
  )
}

export function Keypad({ onDone }) {
  const [value, setValue] = useState('')

  return (
    <div className="keypad">
      <output aria-label="Numéro écrit">{value || '…'}</output>
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
        <button key={n} onClick={() => setValue((v) => (v + n).slice(0, 20))}>{n}</button>
      ))}
      <button onClick={() => setValue((v) => v.slice(0, -1))} aria-label="Effacer">⌫</button>
      <button onClick={() => setValue((v) => (v + '0').slice(0, 20))}>0</button>
      <button className="ok" disabled={!value} onClick={() => { onDone(value); setValue('') }} aria-label="Valider">✔</button>
    </div>
  )
}

// Les deux façons de donner un code : le scanner ou l'écrire
export function CodeInput({ onCode }) {
  return (
    <div className="code-input">
      <Scanner onCode={onCode} />
      <span className="or">ou</span>
      <Keypad onDone={onCode} />
    </div>
  )
}
