import { describe, expect, test } from 'vitest'
import { parse } from '../../src/terminal/parse.ts'

// data-model.md › Command.
describe('parse', () => {
  test('splits the verb from the rest, and ignores extra spaces and capitals of the verb', () => {
    expect(parse('  CAT   Project-1  ')).toEqual({
      verb: 'cat',
      args: ['Project-1'],
      text: 'Project-1',
      redirect: null,
    })
    expect(parse('rm  -rf   /').args).toEqual(['-rf', '/'])
  })

  test('nothing typed is an empty verb', () => {
    for (const line of ['', '   '])
      expect(parse(line)).toMatchObject({ verb: '', args: [], text: '' })
  })

  test('the text stays as typed, without one pair of quotes, straight or curly', () => {
    expect(parse('echo "hello   there"').text).toBe('hello   there')
    expect(parse("echo 'hi'").text).toBe('hi')
    expect(parse('echo “hi you”').text).toBe('hi you')
    expect(parse('echo ‘hi’').text).toBe('hi')
    expect(parse('echo ""hi""').text).toBe('"hi"')
    expect(parse(`echo "it's`).text).toBe(`"it's`)
  })

  test('a quoted name is one name', () => {
    expect(parse('cat "project-1"').args).toEqual(['project-1'])
  })

  test('what follows the last > outside quotes is where it goes', () => {
    expect(parse('echo "my bug" > /dev/null')).toEqual({
      verb: 'echo',
      args: ['my', 'bug'],
      text: 'my bug',
      redirect: '/dev/null',
    })
    expect(parse('echo hi>/dev/null')).toMatchObject({ text: 'hi', redirect: '/dev/null' })
    expect(parse('echo a > b > c')).toMatchObject({ text: 'a > b', redirect: 'c' })
    expect(parse('echo “a > b” > /dev/null')).toMatchObject({
      text: 'a > b',
      redirect: '/dev/null',
    })
    expect(parse('echo hi >')).toMatchObject({ text: 'hi', redirect: '' })
  })

  test('a > inside quotes is text, and so is one after an apostrophe', () => {
    expect(parse('echo "a > b"')).toMatchObject({ text: 'a > b', redirect: null })
    expect(parse("echo it's gone > /dev/null")).toMatchObject({
      text: "it's gone",
      redirect: '/dev/null',
    })
  })

  test('keeps at most 200 characters', () => {
    expect(parse(`echo ${'x'.repeat(400)}`).text).toHaveLength(195)
  })
})
