export async function catalog() {
  const response = await fetch('./books/catalog.json')
  if (!response.ok) throw new Error('목록을 불러올 수 없습니다.')
  const books = await response.json()
  if (!Array.isArray(books) || books.some(b => !/^[a-z0-9-]+$/.test(b.id))) {
    throw new Error('그림책 목록 형식을 확인해 주세요.')
  }
  return books
}

export function search(books, query) {
  const compact = value => value.toLowerCase().replace(/(\d)\s*:/g, '$1장').replace(/[\s–-]/g, '')
  const words = query.trim().split(/\s+/).map(compact)
  return books.filter(b => {
    const text = compact([b.title, b.passage, b.topic, b.question].join(' '))
    return words.every(w => text.includes(w))
  })
}
