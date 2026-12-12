import { useEffect, useRef, useState } from 'react'

// Réduit la photo avant de l'envoyer : plus rapide, et moins de crédit IA
export async function shrink(file, size) {
  const image = await createImageBitmap(file)
  const ratio = Math.min(1, size / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * ratio)
  canvas.height = Math.round(image.height * ratio)
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8)
}

// La caméra dans la page permet de dessiner un repère par-dessus. Le navigateur ne
// l'autorise qu'en localhost ou en https : sinon le champ « capture » ouvre
// l'appareil photo de la tablette.
const useWebcam = () => Boolean(navigator.mediaDevices?.getUserMedia)

// Dessin qui montre ce qu'il faut photographier : une carte ou un livre
function Shape({ shape, className }) {
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      {shape === 'card' ? (
        <>
          <rect x="10" y="25" width="80" height="50" rx="5" />
          <rect x="17" y="34" width="22" height="28" rx="3" />
          <path d="M47 39h35M47 49h26" />
          <path d="M48 58v9M52 58v9M58 58v9M61 58v9M67 58v9M73 58v9M76 58v9M81 58v9" />
        </>
      ) : shape === 'barcode' ? (
        <path d="M14 30v40M22 30v40M27 30v40M36 30v40M44 30v40M49 30v40M58 30v40M64 30v40M73 30v40M78 30v40M86 30v40" />
      ) : (
        <>
          <rect x="7" y="7" width="86" height="86" rx="4" />
          <path d="M18 7v86M32 26h46M40 36h30" />
        </>
      )}
    </svg>
  )
}

function Webcam({ shape, onPhoto, onClose, onFail }) {
  const video = useRef(null)

  useEffect(() => {
    let stream
    let closed = false
    const stop = () => stream?.getTracks().forEach((track) => track.stop())
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 } } })
      .then((s) => {
        stream = s
        if (closed) return stop()
        video.current.srcObject = s
      })
      .catch(() => !closed && onFail())
    return () => {
      closed = true
      stop()
    }
    // la caméra ne démarre qu'une fois
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const take = () => {
    if (!video.current.videoWidth) return
    const canvas = document.createElement('canvas')
    const { videoWidth: width, videoHeight: height } = video.current
    // couverture : on ne garde que le carré du milieu, celui qu'on voit à l'écran
    const side = Math.min(width, height)
    canvas.width = shape === 'book' ? side : width
    canvas.height = shape === 'book' ? side : height
    canvas.getContext('2d').drawImage(video.current, (canvas.width - width) / 2, (canvas.height - height) / 2)
    canvas.toBlob(onPhoto, 'image/jpeg', 0.9)
  }

  return (
    <div className="webcam">
      <p>{{ card: 'Mets la carte ici', barcode: 'Mets le code-barres ici' }[shape] ?? 'Mets le livre ici'}</p>
      {/* un bouton de chaque côté : sous les pouces quand on tient la tablette */}
      <div className="shoot">
        <button type="button" className="big-button yellow clic" onClick={take}>
          <span className="emoji">📸</span>Clic !
        </button>
        <div className={`viewfinder ${shape}`}>
          <video ref={video} autoPlay muted playsInline />
          <Shape shape={shape} className="guide" />
        </div>
        <button type="button" className="big-button yellow clic" onClick={take}>
          <span className="emoji">📸</span>Clic !
        </button>
      </div>
      <button type="button" className="small" onClick={onClose}>Annuler</button>
    </div>
  )
}

// Un gros bouton qui ouvre l'appareil photo
export function PhotoButton({ label, shape, onPhoto }) {
  const [webcam, setWebcam] = useState(false)
  const [refused, setRefused] = useState(false)
  const input = useRef(null)

  const open = () => (useWebcam() && !refused ? setWebcam(true) : input.current.click())

  if (webcam) {
    return (
      <Webcam
        shape={shape}
        onPhoto={(photo) => { setWebcam(false); onPhoto(photo) }}
        onClose={() => setWebcam(false)}
        onFail={() => { setWebcam(false); setRefused(true) }}
      />
    )
  }

  return (
    <>
      <button type="button" className="big-button yellow photo" onClick={open}>
        <Shape shape={shape} className="shape-icon" />📸 {label}
      </button>
      {refused && <p role="status">La caméra est bloquée. Touche le bouton pour choisir une photo.</p>}
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          const file = e.target.files[0]
          e.target.value = ''
          if (file) onPhoto(file)
        }}
      />
    </>
  )
}
