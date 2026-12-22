import { existsSync, readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

const git = (...args) => execFileSync('git', args, {maxBuffer: 128 * 1024 * 1024})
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
const { place } = await import('data:text/javascript,' + encodeURIComponent(staged('src/catalog.js')))
const allowed = ['id', 'title', 'passage', 'topic', 'question', 'tags', 'seconds', 'audio', 'interactive', 'script', 'slides', 'remade']
const seen = new Set()
for (const b of books) {
  assert(Object.keys(b).every(key => allowed.includes(key)), '목록에 공개용이 아닌 필드가 있습니다.')
  assert(typeof b.id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(b.id) && !seen.has(b.id), '그림책 ID 오류')
  seen.add(b.id)
  for (const key of ['title', 'topic', 'passage']) assert(typeof b[key] === 'string' && b[key].trim(), key)
  assert(place(b.passage), b.id + ' 본문은 \'열왕기상 18장\'처럼 성경 이름과 장으로 시작해야 합니다.')
  assert(Array.isArray(b.tags) && b.tags.length > 0 && new Set(b.tags).size === b.tags.length &&
    b.tags.every(t => typeof t === 'string' && t && t === t.trim() && !t.includes('#')), b.id + ' 태그 오류')
  assert(Number.isInteger(b.seconds) && b.seconds > 0)
  assert(b.question === undefined || typeof b.question === 'string')
  for (const flag of ['audio', 'interactive', 'script', 'remade']) assert(b[flag] === undefined || typeof b[flag] === 'boolean')
  assert([undefined, 'pptx', 'html'].includes(b.slides), b.id + ' 슬라이드 형식 오류')
  const dir = 'books/' + b.id + '/'
  for (const file of ['cover.jpg', 'story.mp4']) expected.add(dir + file)
  if (b.audio) expected.add(dir + 'story.mp3')
  // 넘겨 보기는 소리를 안에 담지 않고 옆의 story.mp3를 재생합니다.
  assert(!b.interactive || b.audio, b.id + ' 넘겨 보기에는 story.mp3가 필요합니다.')
  if (b.interactive) expected.add(dir + 'story.html')
  if (b.script) expected.add(dir + 'script.docx')
  if (b.slides) expected.add(dir + 'slides.' + b.slides)
}
for (const name of names) assert(expected.delete(name), '공개 목록 밖의 파일이 있습니다. 스테이징 내용을 확인하세요.')
assert.equal(expected.size, 0, '필수 공개 파일 누락 ' + [...expected].join(', '))
const sensitive = /(?:[a-z]:[\\/]Users[\\/]|\b[a-z]:[\\/][\w가-힣 .()-]{1,128}[\\/]|file:\/{2,3}|\/home\/[^/ ]+\/|\/Users\/[^/ ]+\/|OneDrive[\\/]|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_[\w]{32,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b[\w.+-]{1,64}@[\w.-]{1,255}\.[A-Za-z]{2,}\b)/i
// 자료에 남기 쉬운 이름·교회명·교사용 메모 표기입니다. 실제 이름은 공개 저장소에 적지 않고,
// git에서 제외한 .local/private-words.txt에 한 줄에 하나씩 적어 두면 함께 검사합니다.
const personal = /[가-힣]{2,4}\s*(?:교사|전도사|목사|강도사)(?:님|[이가은는을를의와께]|(?![가-힣]))|[가-힣]교회|담당\s*[:：|]|(?:교사용?|진행)\s*(?:진행\s*)?메모/
const wordsFile = '.local/private-words.txt'
const privateWords = existsSync(wordsFile)
  ? readFileSync(wordsFile, 'utf8').split(/\r?\n/).map(w => w.trim()).filter(Boolean) : []
const plain = xml => xml.replace(/<\/(?:a|w):p>/g, '\n').replace(/<[^>]+>/g, '')
function inspect(name, text) {
  if (sensitive.test(text)) throw new Error(name + ' 파일에 로컬 경로, 이메일 또는 인증정보로 보이는 값이 있습니다.')
  if (privateWords.some(w => text.includes(w))) throw new Error(name + ' 파일에 비공개 낱말이 있습니다.')
}

// docx와 pptx는 ZIP이므로 중앙 디렉터리를 읽어 안에 든 파일을 하나씩 풉니다.
function* unzip(data, name) {
  let end = data.length - 22
  while (end >= 0 && data.readUInt32LE(end) !== 0x06054b50) end--
  assert(end >= 0, name + ' 압축 파일을 읽을 수 없습니다.')
  let at = data.readUInt32LE(end + 16)
  for (let n = data.readUInt16LE(end + 10); n > 0; n--) {
    assert.equal(data.readUInt32LE(at), 0x02014b50, name + ' 압축 목록 오류')
    const [method, size, nameSize, extra, comment, start] = [data.readUInt16LE(at + 10), data.readUInt32LE(at + 20),
      data.readUInt16LE(at + 28), data.readUInt16LE(at + 30), data.readUInt16LE(at + 32), data.readUInt32LE(at + 42)]
    assert(method === 0 || method === 8, name + ' 지원하지 않는 압축 방식')
    const path = data.toString('utf8', at + 46, at + 46 + nameSize)
    const from = start + 30 + data.readUInt16LE(start + 26) + data.readUInt16LE(start + 28)
    const body = data.subarray(from, from + size)
    yield [path, method ? inflateRawSync(body) : body]
    at += 46 + nameSize + extra + comment
  }
}
const officeParts = new RegExp('^(?:\\[Content_Types\\]\\.xml|_rels/\\.rels|docProps/(?:core|app)\\.xml|' +
  'word/(?:_rels/document\\.xml\\.rels|(?:document|styles|settings|webSettings|fontTable|numbering|stylesWithEffects)\\.xml|theme/theme\\d+\\.xml)|' +
  'ppt/(?:_rels/presentation\\.xml\\.rels|(?:presentation|presProps|viewProps|tableStyles)\\.xml|theme/theme\\d+\\.xml|fonts/\\w+\\.fntdata|' +
  '(?:slides|slideLayouts|slideMasters)/(?:_rels/)?\\w+\\.xml(?:\\.rels)?|media/\\w+\\.(?:jpg|jpeg|png)))$')
function office(name, data) {
  let core = false
  for (const [path, body] of unzip(data, name)) {
    const where = name + ' 안의 ' + path
    assert(officeParts.test(path), where + ': 공개용이 아닌 부분입니다(노트, 메모, 편집 이력, 미리보기 등).')
    if (path.includes('/media/')) {
      for (const mark of ['Exif\0', 'c2pa', 'ns.adobe.com/xap', 'tEXt', 'iTXt'])
        assert(!body.includes(mark), where + ': 그림 메타데이터가 남아 있습니다.')
    } else if (!path.endsWith('.fntdata')) {
      const xml = body.toString('utf8')
      inspect(where, xml)
      inspect(where, plain(xml))
      if (personal.test(plain(xml))) throw new Error(where + ': 이름, 교회명 또는 교사용 메모로 보이는 글이 있습니다.')
      assert(!/TargetMode="External"/.test(xml), where + ': 외부 연결이 있습니다.')
      if (path === 'docProps/core.xml') {
        core = true
        assert(!/<(?:dc:creator|dc:description|cp:lastModifiedBy|cp:keywords|cp:category)\b[^>]*>[^<]/.test(xml), where + ': 작성자 정보가 있습니다.')
      }
      if (path === 'docProps/app.xml') assert(!/<(?:Company|Manager)>[^<]/.test(xml), where + ': 회사 정보가 있습니다.')
    }
  }
  assert(core, name + ' 문서 속성을 찾을 수 없습니다.')
}

for (const name of names) {
  const content = staged(name)
  assert(content.length < 100 * 1024 * 1024, name + ' 파일이 GitHub의 100MB 제한을 넘습니다.')
  if (name !== '.nojekyll') assert(content.length > 0, name)
  // 압축 오디오와 영상의 임의 바이트 대신 게시되는 컨테이너와 스트림의 메타데이터를 검사합니다.
  const media = /\.mp[34]$/.test(name)
  if (media) assert(readFileSync(name).equals(content), '미디어 파일의 스테이징 버전과 로컬 버전이 다릅니다.')
  if (/\.(?:docx|pptx)$/.test(name)) {
    office(name, content)
    continue
  }
  const text = media
    ? execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format_tags:stream_tags:chapter_tags',
        '-of', 'json', '-i', name], { encoding: 'utf8' })
    : content.toString('utf8')
  if (name.endsWith('/story.html')) {
    assert(text.includes('src="story.mp3"') && !text.includes('data:audio/'), name + ' 소리를 story.mp3로 분리하세요.')
  }
  // 첫 화면의 만든 사람 소개에는 교회명을 밝힙니다. 사람 이름과 나머지 비공개 낱말은 그대로 검사합니다.
  inspect(name, name === 'index.html' ? text.replace(/[가-힣]+교회/g, '') : text)
  if (/^books\//.test(name) && !media && personal.test(text)) throw new Error(name + ' 파일에 이름, 교회명 또는 교사용 메모로 보이는 글이 있습니다.')
}
console.log('공개 목록과 경로 점검 완료', books.length, '편', names.length, '개 파일,', privateWords.length ? '비공개 낱말 ' + privateWords.length + '개 검사' : '비공개 낱말 목록 없음')
