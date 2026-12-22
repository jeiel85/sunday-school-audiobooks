// 성경 66권을 책 순서대로 적은 목록입니다. 정렬과 공개 검사에 함께 씁니다.
const BIBLE = (
  '창세기 출애굽기 레위기 민수기 신명기 여호수아 사사기 룻기 사무엘상 사무엘하 열왕기상 열왕기하 역대상 역대하 ' +
  '에스라 느헤미야 에스더 욥기 시편 잠언 전도서 아가 이사야 예레미야 예레미야애가 에스겔 다니엘 호세아 요엘 아모스 ' +
  '오바댜 요나 미가 나훔 하박국 스바냐 학개 스가랴 말라기 마태복음 마가복음 누가복음 요한복음 사도행전 로마서 ' +
  '고린도전서 고린도후서 갈라디아서 에베소서 빌립보서 골로새서 데살로니가전서 데살로니가후서 디모데전서 디모데후서 ' +
  '디도서 빌레몬서 히브리서 야고보서 베드로전서 베드로후서 요한일서 요한이서 요한삼서 유다서 요한계시록'
).split(' ')

export async function catalog() {
  const response = await fetch('./books/catalog.json')
  if (!response.ok) throw new Error('목록을 불러올 수 없습니다.')
  const books = await response.json()
  if (!Array.isArray(books) || books.some(b => !/^[a-z0-9-]+$/.test(b.id))) {
    throw new Error('그림책 목록 형식을 확인해 주세요.')
  }
  return books
}

// '열왕기하 17장 7–17절'을 [11, 17, 7]처럼 책 순서, 장, 절로 바꿉니다. 읽을 수 없으면 null입니다.
export function place(passage) {
  const [, name, chapter, verse] = passage.match(/^(\S+) (\d+)(?:[장편] (\d+))?/) ?? []
  const book = BIBLE.indexOf(name)
  return book < 0 ? null : [book, Number(chapter), Number(verse ?? 0)]
}

const byPlace = (a, b) => {
  const [x, y] = [a, b].map(({passage}) => place(passage) ?? [BIBLE.length, 0, 0])
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}
const byText = key => (a, b) => a[key].localeCompare(b[key], 'ko') || byPlace(a, b)
const orders = {passage: byPlace, topic: byText('topic'), title: byText('title')}

// 목록 파일의 순서가 최근 설교순이라 그 밖의 값이면 그대로 둡니다.
export function sort(books, order) {
  return orders[order] ? [...books].sort(orders[order]) : books
}

const fields = {
  passage: b => [b.passage],
  topic: b => [b.topic],
  title: b => [b.title],
  tags: b => b.tags,
  all: b => [b.title, b.passage, b.topic, b.question, ...b.tags]
}

export function search(books, query, field = 'all') {
  const compact = value => value.toLowerCase().replace(/(\d)\s*:/g, '$1장').replace(/[\s#–-]/g, '')
  const words = query.trim().split(/\s+/).map(compact)
  return books.filter(b => {
    const text = compact(fields[field](b).join('|'))
    return words.every(w => text.includes(w))
  })
}
