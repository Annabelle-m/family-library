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
  if (!res.ok) throw Object.assign(new Error(data.error), { status: res.status })
  return data
}

export const enter = (value) => request('enter', { value })
export const getState = () => request('state')
export const login = (kind, value) => request('login', { kind, value })
export const saveSecret = (kind, value) => request('secret', { kind, value })
export const saveBook = (book) => request('books', book)
export const deleteBook = (id) => request('books/delete', { id })
export const saveReader = (reader) => request('readers', reader)
export const deleteReader = (id) => request('readers/delete', { id })
export const findIsbn = (code) => request('isbn', { code })
export const recognize = (kind, image) => request('recognize', { kind, image })
export const lend = (bookId, readerId) => request('loans', { bookId, readerId })
export const giveBack = (bookId) => request('returns', { bookId })
