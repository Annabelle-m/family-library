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

// Sur tablette, le champ « capture » ouvre directement l'appareil photo.
// Sur ordinateur il ouvrirait un choix de fichier : on montre alors la webcam.
const useWebcam = () =>
  !window.matchMedia('(pointer: coarse)').matches && Boolean(navigator.mediaDevices?.getUserMedia)

function Webcam({ onPhoto, onClose, onFail }) {
  const video = useRef(null)

  useEffect(() => {
    let stream
    let closed = false
    const stop = () => stream?.getTracks().forEach((track) => track.stop())
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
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
    canvas.width = video.current.videoWidth
    canvas.height = video.current.videoHeight
    canvas.getContext('2d').drawImage(video.current, 0, 0)
    canvas.toBlob(onPhoto, 'image/jpeg', 0.9)
  }

  return (
    <div className="webcam">
      <video ref={video} autoPlay muted playsInline />
      <div className="row">
        <button type="button" className="big-button yellow" onClick={take}>📸 Clic !</button>
        <button type="button" className="small" onClick={onClose}>Annuler</button>
      </div>
    </div>
  )
}

// Un gros bouton qui ouvre l'appareil photo
export function PhotoButton({ label, onPhoto }) {
  const [webcam, setWebcam] = useState(false)
  const [refused, setRefused] = useState(false)
  const input = useRef(null)

  const open = () => (useWebcam() && !refused ? setWebcam(true) : input.current.click())

  if (webcam) {
    return (
      <Webcam
        onPhoto={(photo) => { setWebcam(false); onPhoto(photo) }}
        onClose={() => setWebcam(false)}
        onFail={() => { setWebcam(false); setRefused(true) }}
      />
    )
  }

  return (
    <>
      <button type="button" className="big-button yellow photo" onClick={open}>
        <span className="emoji">📸</span>{label}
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
