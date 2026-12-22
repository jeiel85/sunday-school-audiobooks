const $ = selector => document.querySelector(selector)
export const input = $('input')
export const field = $('#field')
export const order = $('#sort')
const video = $('video')
const title = document.title

export function status(message) {
  $('#status').textContent = message
}

function tags(list, book) {
  list.replaceChildren(...book.tags.map(tag => {
    const link = document.createElement('a')
    link.href = '#tag/' + encodeURIComponent(tag)
    link.textContent = '#' + tag
    const item = document.createElement('li')
    item.append(link)
    return item
  }))
}

export function focusShelf() {
  $('#shelf-name').focus()
}

export function focusAbout() {
  $('#about-name').focus()
}

export function cards(books) {
  const items = books.map(b => {
    const card = $('#card').content.firstElementChild.cloneNode(true)
    const fill = (selector, value) => card.querySelector(selector).textContent = value
    card.querySelector('h3 a').href = '#book/' + b.id
    const image = card.querySelector('img')
    image.src = './books/' + b.id + '/cover.jpg'
    image.loading = 'lazy'
    fill('h3 a', b.title)
    fill('.passage', b.passage)
    fill('.topic', b.topic)
    fill('.question', b.question ?? '')
    tags(card.querySelector('.tags'), b)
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
  tags($('#reader .tags'), book)
  const save = (link, file, name) => {
    link.href = path + file
    link.download = book.title + ' ' + name
  }
  $('#script').hidden = !book.script
  if (book.script) save($('#script'), 'script.docx', '설교 스크립트.docx')
  const slides = $('#slides')
  slides.hidden = !book.slides
  // HTML 슬라이드는 휴대폰에서 저장해도 열기 어려워 바로 엽니다.
  if (book.slides === 'html') {
    slides.removeAttribute('download')
    slides.href = path + 'slides.html'
    slides.textContent = '슬라이드 열기'
  } else if (book.slides) {
    save(slides, 'slides.pptx', '설교 슬라이드.pptx')
    slides.textContent = '슬라이드 저장 (PPT)'
  }
  $('#materials').hidden = !book.script && !book.slides
  const parts = [book.script && '대본', book.slides && '화면'].filter(Boolean).join('과 ')
  $('#materials p span').textContent = book.remade
    ? '전한 설교를 바탕으로 새로 쓴 ' + parts + '이에요. 그림은 AI로 새로 만들었어요.'
    : '실제로 설교할 때 쓴 ' + parts + '이에요.'
  $('#reader h2').focus({preventScroll: true})
  window.scrollTo(0, 0)
}
video.addEventListener('error', () => {
  if (video.hasAttribute('src')) status('영상을 재생할 수 없어요. 아래에서 영상을 저장해 주세요.')
})
