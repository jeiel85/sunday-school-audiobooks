import { catalog, search } from './catalog.js'
import { input, cards, display, status } from './view.js'

try {
  const books = await catalog()
  function route() {
    const book = books.find(b => location.hash === '#book/' + b.id)
    display(book)
    if (!book && location.hash.startsWith('#book/')) status('해당 그림책을 찾을 수 없어 책장을 열었어요.')
  }
  const filter = () => cards(search(books, input.value))
  input.addEventListener('input', filter)
  window.addEventListener('hashchange', route)
  filter()
  route()
} catch (error) {
  input.disabled = true
  status('그림책 목록을 열 수 없어요. 잠시 후 새로 고침해 주세요.')
  console.error(error)
}
