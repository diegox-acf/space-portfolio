import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import ReactMarkdown from 'react-markdown'
import { describe, expect, test } from 'vitest'
import { profile, projects, roles } from '../../content/index.ts'
import { safeHref } from '../../src/lib/links.ts'
import { lineText, type Line } from '../../src/terminal/lines.ts'
import { readMarkdown } from '../../src/terminal/markdown.ts'

// Research R6: our small reader against the pages' library, set up as in src/ui/markdown.tsx.
const DROPPED = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img']
const decode = (html: string) =>
  html
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, '&')
const flat = (text: string) => text.replace(/\s+/g, ' ').trim()

function page(source: string) {
  const html = renderToStaticMarkup(
    createElement(
      ReactMarkdown,
      { skipHtml: true, disallowedElements: DROPPED, unwrapDisallowed: true },
      source,
    ),
  )
  const links = [...html.matchAll(/<a href="([^"]*)"[^>]*>(.*?)<\/a>/g)]
    .map(([, href, inside]) => ({
      href: decode(href!),
      text: decode(inside!.replace(/<[^>]+>/g, '')),
    }))
    .filter(({ href }) => safeHref(href))
  const text = decode(html.replace(/<br\/?>|<\/(?:p|li|pre)>/g, ' ').replace(/<[^>]+>/g, ''))
  return { text: flat(text), links, items: (html.match(/<li>/g) ?? []).length }
}
const linksOf = (lines: Line[]) =>
  lines.flatMap((line) =>
    line.kind === 'text' ? line.parts.filter((p) => typeof p !== 'string' && 'href' in p) : [],
  )
const read = (source: string) => {
  const lines = readMarkdown(source)
  return {
    text: flat(lines.map(lineText).join(' ')),
    links: linksOf(lines),
    items: lines.filter((line) => line.kind === 'text' && line.mark).length,
  }
}

const FIELDS = [
  ['the bio', profile.bio],
  ...projects.map((p) => [p.slug, p.summary]),
  ...roles.map((r) => [r.slug, r.summary]),
] as [string, string][]

const SAMPLES = {
  paragraphs: 'One line\nand its second half.\n\nAnother paragraph.',
  'hard breaks': 'First  \nsecond\\\nthird',
  emphasis: 'A **bold**, an *italic*, a ***both***, __bold__ and _italic_ word.',
  nested: '**bold with *italic* inside** and *italic with **bold** inside*',
  'not emphasis': 'snake_case_name, 2 * 3 * 4, a * b, **open',
  code: 'Run `pnpm **dev**` and `` a`b `` now',
  links:
    'See [the site](https://example.com), [**bold** one](https://example.com/a_(b) "Title"), [mail](mailto:a@b.co), [here](/projects/project-1) and <https://example.org>.',
  'unsafe links':
    'A [script](javascript:alert(1)), a [host](//evil.com) and a [plain](http://example.com) one.',
  'placeholders and brackets': '[Summary: the problem, what I built] and [x] and a [y] (z)',
  escapes: 'Not \\*bold\\*, a \\[bracket\\], a back\\slash',
  entities: 'Fish &amp; chips &lt;b&gt; &#169; &nope;',
  bullets: 'Before:\n\n- one\n- **two**\n  goes on\n- three\n\nAfter.',
  numbers: '1. one\n2. two\n3. three',
  'a list inside': '- one\n  - inner\n- two',
  'a list right after text': 'Before:\n- one\n- two',
  heading: '# Title\n\nText\n\nUnder\n---\n\nMore',
  quote: '> quoted\n> text\n\nplain',
  'a picture': 'Look ![alt](https://example.com/a.png) here',
  'a rule': 'One\n\n---\n\nTwo',
  fence: 'Before\n\n```\nlet a = *1*\n```\n\nAfter',
  'code that looks like a fence': '```pnpm dev``` starts it.\n\nMore text.',
  'a year at the start of a line': 'I joined the team in\n2019. It grew fast.',
  'an entity in an address': '[q](https://example.com/?a=1&amp;b=2) and [r](https://e.com/a\\_b)',
  'a mail address': 'Write to <mailto:a@b.co>, not <javascript:x>',
  'bold over a break': '**bold  \nmore** and\\\n*so on*',
  'bold inside italic': '***a** b* and ***b* a**',
  'a word that is no entity': 'A &constructor; here',
}

describe('the same text, links and items as the page', () => {
  test.each(FIELDS)('%s', (_, source) => expect(read(source)).toEqual(page(source)))
  test.each(Object.entries(SAMPLES))('%s', (_, source) =>
    expect(read(source)).toEqual(page(source)),
  )
})

describe('as lines', () => {
  const kinds = (source: string) =>
    readMarkdown(source).map((line) => (line.kind === 'gap' ? '' : lineText(line)))

  test('a gap between paragraphs, none inside one, none at the ends', () => {
    expect(kinds('\nOne\ntwo  \nthree\n\n\nFour\n')).toEqual(['One two', 'three', '', 'Four'])
  })

  test('items hang at their mark; a list inside is indented; no gaps in a list', () => {
    expect(readMarkdown('- one\n  - in\n\n- two')).toMatchObject([
      { mark: '*', indent: 0, parts: ['one'] },
      { mark: '*', indent: 1, parts: ['in'] },
      { mark: '*', indent: 0, parts: ['two'] },
    ])
    expect(readMarkdown('1. a\n1. b\n1. c')).toMatchObject([
      { mark: '1.' },
      { mark: '2.' },
      { mark: '3.' },
    ])
  })

  test('HTML is only ever text', () => {
    expect(kinds('A <b onclick="x()">tag</b>')).toEqual(['A <b onclick="x()">tag</b>'])
    expect(kinds('<script>alert(1)</script>')).toEqual(['<script>alert(1)</script>'])
  })
})
