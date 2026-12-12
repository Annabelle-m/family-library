async function request(path, body) {
  const res = await fetch(
    `/api/${path}`,
    body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  const data = await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}

export const getState = () => request('state')
export const lend = (bookId, readerId) => request('loans', { bookId, readerId })
export const giveBack = (bookId) => request('returns', { bookId })
