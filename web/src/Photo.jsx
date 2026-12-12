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

// Un gros bouton qui ouvre l'appareil photo de la tablette
export function PhotoButton({ label, onPhoto }) {
  return (
    <label className="big-button yellow photo" tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.click()}>
      <span className="emoji">📸</span>{label}
      <input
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
    </label>
  )
}
