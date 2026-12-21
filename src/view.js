const $ = selector => document.querySelector(selector)
export const input = $('input')
const video = $('video')
const title = document.title

export function status(message) {
  $('#status').textContent = message
}

export function cards(books) {
  const items = books.map(b => {
    const card = $('#card').content.firstElementChild.cloneNode(true)
    const fill = (selector, value) => card.querySelector(selector).textContent = value
    card.href = '#book/' + b.id
    const image = card.querySelector('img')
    image.src = './books/' + b.id + '/cover.jpg'
    image.loading = 'lazy'
    fill('h3', b.title)
    fill('.passage', b.passage)
    fill('.topic', b.topic)
    fill('.question', b.question ?? '')
    fill('.time', Math.floor(b.seconds / 60) + ':' + String(b.seconds % 60).padStart(2, '0'))
    return card
  })
  $('#grid').replaceChildren(...items)
  $('#count').textContent = books.length + '편'
  $('#empty').hidden = books.length > 0
}

export function display(book) {
  const previous = $('#reader').hidden ? null : video.dataset.id
  video.pause()
  $('#shelf').hidden = !!book
  $('#reader').hidden = !book
  document.body.classList.toggle('reading', !!book)
  status('')
  if (!book) {
    document.title = title
    video.removeAttribute('src')
    video.load()
    if (previous) $('#grid a[href="#book/' + previous + '"]')?.focus()
    return
  }
  document.title = book.title + ' · 말씀 그림책'
  const path = './books/' + book.id + '/'
  $('#reader h2').textContent = book.title
  $('.details').textContent = book.passage + '　·　' + book.topic
  video.dataset.id = book.id
  video.poster = path + 'cover.jpg'
  video.src = path + 'story.mp4'
  $('#listen').hidden = !book.audio
  $('#listen').href = path + 'story.mp3'
  $('#book').hidden = !book.interactive
  $('#book').href = path + 'story.html'
  $('#download').href = video.src
  $('#reader h2').focus({preventScroll: true})
  window.scrollTo(0, 0)
}
video.addEventListener('error', () => {
  if (video.hasAttribute('src')) status('영상을 재생할 수 없어요. 아래에서 영상을 저장해 주세요.')
})
