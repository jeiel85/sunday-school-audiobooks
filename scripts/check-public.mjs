import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const git = (...args) => execFileSync('git', args, {maxBuffer: 100 * 1024 * 1024})
const staged = path => git('show', ':' + path)
const names = git('ls-files', '--stage', '-z').toString().split('\0').filter(Boolean).map(entry => {
  assert.match(entry, /^100644 [a-f0-9]+ 0\t/, '일반 파일만 공개할 수 있습니다.')
  return entry.split('\t')[1]
})
const expected = new Set([
  '.gitignore', '.nojekyll', 'README.md', 'index.html', 'assets/shepherds.jpg',
  'src/app.js', 'src/catalog.js', 'src/view.js', 'src/style.css',
  'books/catalog.json', 'scripts/check-public.mjs'
])
const books = JSON.parse(staged('books/catalog.json'))
assert(Array.isArray(books) && books.length > 0)
const allowed = ['id', 'title', 'passage', 'topic', 'question', 'seconds', 'audio', 'interactive']
const seen = new Set()
for (const b of books) {
  assert(Object.keys(b).every(key => allowed.includes(key)), '목록에 공개용이 아닌 필드가 있습니다.')
  assert(typeof b.id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(b.id) && !seen.has(b.id), '그림책 ID 오류')
  seen.add(b.id)
  for (const key of ['title', 'topic', 'passage']) assert(typeof b[key] === 'string' && b[key].trim(), key)
  assert(Number.isInteger(b.seconds) && b.seconds > 0)
  assert(b.question === undefined || typeof b.question === 'string')
  for (const flag of ['audio', 'interactive']) assert(b[flag] === undefined || typeof b[flag] === 'boolean')
  const dir = 'books/' + b.id + '/'
  for (const file of ['cover.jpg', 'story.mp4']) expected.add(dir + file)
  if (b.audio) expected.add(dir + 'story.mp3')
  if (b.interactive) expected.add(dir + 'story.html')
}
for (const name of names) assert(expected.delete(name), '공개 목록 밖의 파일이 있습니다. 스테이징 내용을 확인하세요.')
assert.equal(expected.size, 0, '필수 공개 파일 누락 ' + [...expected].join(', '))
const sensitive = /(?:[a-z]:[\\/]Users[\\/]|\b[a-z]:[\\/][\w가-힣 .()-]{1,128}[\\/]|file:\/{2,3}|\/home\/[^/ ]+\/|\/Users\/[^/ ]+\/|OneDrive[\\/]|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[\w]{32,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b[\w.+-]{1,64}@[\w.-]{1,255}\.[A-Za-z]{2,}\b)/i
for (const name of names) {
  const content = staged(name)
  if (name !== '.nojekyll') assert(content.length > 0, name)
  // 압축 오디오와 영상의 임의 바이트 대신 게시되는 컨테이너와 스트림의 메타데이터를 검사합니다.
  const media = /\.mp[34]$/.test(name)
  if (media) assert(readFileSync(name).equals(content), '미디어 파일의 스테이징 버전과 로컬 버전이 다릅니다.')
  const text = media
    ? execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format_tags:stream_tags:chapter_tags',
        '-of', 'json', '-i', name], { encoding: 'utf8' })
    : content.toString('utf8')
  if (sensitive.test(text)) throw new Error(name + ' 파일에 로컬 경로, 이메일 또는 인증정보로 보이는 값이 있습니다.')
}
console.log('공개 목록과 경로 점검 완료', books.length, '편', names.length, '개 파일')
