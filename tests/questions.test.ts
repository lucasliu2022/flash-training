import assert from 'node:assert/strict'
import test from 'node:test'
import { WORDS, WORD_MAP } from '@/lib/data'
import {
  OPTION_COUNT,
  QUESTION_TYPE_LABEL,
  chooseQuestionType,
  generateQuestion,
  normalizeSpelling,
} from '@/lib/game/questions'

const beginner = WORDS.find((w) => w.theme === 'daily' && w.level === 'beginner')!
const intermediate = WORDS.find((w) => w.theme === 'daily' && w.level === 'intermediate')!
const advanced = WORDS.find((w) => w.theme === 'work' && w.level === 'advanced')!

test('QUESTION_TYPE_LABEL 覆盖全部题型', () => {
  assert.deepEqual(Object.keys(QUESTION_TYPE_LABEL).sort(), ['image', 'meaning', 'spell', 'word'])
  for (const label of Object.values(QUESTION_TYPE_LABEL)) assert.ok(label.length > 0)
})

test('chooseQuestionType：关卡模式按遭遇次数与连对轮换', () => {
  // 首次遭遇 & 答错后（streak=0）均为看词选义
  for (const word of [beginner, intermediate, advanced]) {
    assert.equal(chooseQuestionType(word, 0, 0, 2), 'meaning')
    assert.equal(chooseQuestionType(word, 5, 0, 2), 'meaning')
    assert.equal(chooseQuestionType(word, 0, 3, 3), 'meaning')
  }

  // 连对 1 次：入门→图词匹配；进阶/高阶→看义选词
  assert.equal(chooseQuestionType(beginner, 1, 1, 2), 'image')
  assert.equal(chooseQuestionType(intermediate, 1, 1, 2), 'word')
  assert.equal(chooseQuestionType(advanced, 1, 1, 3), 'word')

  // 高阶词临近掌握（streak >= target - 1）必须拼写
  assert.equal(chooseQuestionType(advanced, 3, 2, 3), 'spell')
  // 进阶词目标 2：streak 1 时还差一次，不出拼写
  assert.equal(chooseQuestionType(intermediate, 2, 1, 2), 'word')
  // 高阶词目标 2（如复习/自定义）时 streak 1 即拼写
  assert.equal(chooseQuestionType(advanced, 2, 1, 2), 'spell')

  // 连对 >= 2 且非拼写：遭遇偶数→图词匹配，奇数→看义选词
  assert.equal(chooseQuestionType(intermediate, 2, 2, 5), 'image')
  assert.equal(chooseQuestionType(intermediate, 3, 2, 5), 'word')
  assert.equal(chooseQuestionType(intermediate, 4, 2, 5), 'image')
})

test('chooseQuestionType：复习模式（target<=1）按难度随机混合题型', () => {
  const firstRng = () => 0
  const lastRng = () => 0.999
  assert.equal(chooseQuestionType(beginner, 0, 0, 1, firstRng), 'meaning')
  assert.equal(chooseQuestionType(beginner, 0, 0, 1, lastRng), 'word')
  assert.equal(chooseQuestionType(intermediate, 0, 0, 1, firstRng), 'meaning')
  assert.equal(chooseQuestionType(intermediate, 0, 0, 1, lastRng), 'image')
  assert.equal(chooseQuestionType(advanced, 0, 0, 1, firstRng), 'word')
  assert.equal(chooseQuestionType(advanced, 0, 0, 1, lastRng), 'image')

  const seen = new Set<string>()
  let seed = 0
  const lcg = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
  for (let i = 0; i < 200; i++) seen.add(chooseQuestionType(intermediate, i, 0, 1, lcg))
  assert.deepEqual([...seen].sort(), ['image', 'meaning', 'word'])
})

test('选择题：4 个不重复选项，包含正确项，标签不重复', () => {
  for (const type of ['meaning', 'word', 'image'] as const) {
    for (let i = 0; i < 40; i++) {
      const word = WORDS[(i * 7) % WORDS.length]
      const q = generateQuestion(word, type)
      assert.equal(q.type, type)
      assert.equal(q.wordId, word.id)
      assert.equal(q.answerId, word.id)
      assert.equal(q.options?.length, OPTION_COUNT)
      const ids = q.options!.map((o) => o.id)
      const labels = q.options!.map((o) => o.label)
      assert.equal(new Set(ids).size, OPTION_COUNT)
      assert.equal(new Set(labels).size, OPTION_COUNT)
      assert.ok(ids.includes(word.id))

      const correct = q.options!.find((o) => o.id === word.id)!
      if (type === 'meaning') {
        assert.equal(q.prompt, word.word)
        assert.equal(q.promptSub, `${word.phonetic} · ${word.pos}`)
        assert.equal(correct.label, word.meaning)
        for (const opt of q.options!) {
          if (opt.id !== word.id) assert.notEqual(opt.label, word.meaning)
          assert.ok(WORD_MAP[opt.id])
        }
      } else if (type === 'word') {
        assert.equal(q.prompt, word.meaning)
        assert.equal(q.promptSub, word.pos)
        assert.equal(correct.label, word.word)
        assert.equal(q.options!.find((o) => o.id === word.id)!.label, WORD_MAP[word.id].word)
      } else {
        assert.equal(q.prompt, word.emoji)
        assert.equal(q.promptSub, '选出对应的单词')
        assert.equal(correct.label, word.word)
      }
    }
  }
})

test('拼写题：题干为释义 + 词性 + 音标，答案小写且无选项', () => {
  const q = generateQuestion(advanced, 'spell')
  assert.equal(q.type, 'spell')
  assert.equal(q.prompt, advanced.meaning)
  assert.equal(q.promptSub, advanced.pos)
  assert.equal(q.phonetic, advanced.phonetic)
  assert.equal(q.answerText, advanced.word.toLowerCase())
  assert.equal(q.options, undefined)
  assert.equal(q.answerId, undefined)
})

test('干扰项优先同主题同难度', () => {
  const word = WORDS.find((w) => w.theme === 'food' && w.level === 'intermediate')!
  const q = generateQuestion(word, 'word')
  for (const option of q.options!) {
    if (option.id === word.id) continue
    const candidate = WORD_MAP[option.id]
    assert.equal(candidate.theme, 'food')
    assert.equal(candidate.level, 'intermediate')
    assert.notEqual(candidate.id, word.id)
  }
})

test('normalizeSpelling：忽略大小写与首尾空格，压缩中间空白', () => {
  assert.equal(normalizeSpelling('  Hello  '), 'hello')
  assert.equal(normalizeSpelling('COFFEE'), 'coffee')
  assert.equal(normalizeSpelling('ice   cream '), 'ice cream')
  assert.equal(normalizeSpelling('\tTea\n'), 'tea')
})
