import { catalog, search, sort } from './catalog.js'
import { input, field, order, cards, display, status, focusShelf, focusAbout } from './view.js'

try {
  const books = await catalog()
  let last = ''
  const filter = () => cards(sort(search(books, input.value, field.value), order.value))
  const find = (query, by) => {
    input.value = query
    field.value = by
    filter()
  }
  function route() {
    const hash = location.hash
    const book = books.find(b => hash === '#book/' + b.id)
    const tag = books.flatMap(b => b.tags).find(t => hash === '#tag/' + encodeURIComponent(t))
    // 태그로 연 책장에서 바로 책장 주소로 돌아오면 태그 조건도 풉니다.
    if (tag) find(tag, 'tags')
    else if (!book && last.startsWith('#tag/')) find('', 'all')
    display(book)
    if (tag) focusShelf()
    if (hash === '#about') focusAbout()
    if (!book && hash.startsWith('#book/')) status('해당 그림책을 찾을 수 없어 책장을 열었어요.')
    last = hash
  }
  // 직접 조건을 바꾸면 주소에 남은 태그가 화면과 어긋나지 않게 지웁니다.
  function change() {
    if (location.hash.startsWith('#tag/')) {
      history.replaceState(null, '', '#library')
      last = '#library'
    }
    filter()
  }
  input.addEventListener('input', change)
  field.addEventListener('change', change)
  order.addEventListener('change', filter)
  window.addEventListener('hashchange', route)
  filter()
  route()
} catch (error) {
  for (const control of [input, field, order]) control.disabled = true
  status('그림책 목록을 열 수 없어요. 잠시 후 새로 고침해 주세요.')
  console.error(error)
}
