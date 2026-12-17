import { describe, expect, it } from 'vitest'
import { processArticleHtml } from '@/composables/useArticleProcessor'

describe('processArticleHtml', () => {
  it('strips dangerous scripts, inline handlers, javascript URLs, and style tags', () => {
    const dirty = `
      <style>body { display: none; }</style>
      <p onclick="alert(1)">Hello <a href="javascript:alert(2)">Bad</a> <a href="https://vuejs.org">Vue</a></p>
      <img src="https://example.com/pic.jpg" srcset="javascript:alert(4)" alt="Pic" onerror="alert(3)" />
      <video poster="javascript:alert(5)"></video>
      <svg><a xlink:href="javascript:alert(6)">bad</a></svg>
      <script>window.pwned = true</script>
    `
    const result = processArticleHtml(dirty, 'https://example.com/post')

    expect(result.sanitizedHtml).not.toContain('<script')
    expect(result.sanitizedHtml).not.toContain('<style')
    expect(result.sanitizedHtml).not.toContain('onclick')
    expect(result.sanitizedHtml).not.toContain('onerror')
    expect(result.sanitizedHtml).not.toContain('javascript:')
    expect(result.sanitizedHtml).toContain('target="_blank"')
    expect(result.sanitizedHtml).toContain('rel="noopener noreferrer"')
  })

  it('highlights code blocks, extracts zoomable images, detects footnotes, and estimates reading time', () => {
    const html = `
      <p>Intro text with enough words to read.<sup class="footnote"><a href="#fn-1">1</a></sup></p>
      <pre><code class="language-typescript">const answer: number = 42</code></pre>
      <img src="/assets/hero.png" alt="Hero diagram" />
      <p id="fn-1">Footnote text</p>
    `
    const result = processArticleHtml(html, 'https://blog.example.com/articles/1')

    expect(result.sanitizedHtml).toContain('flux-code-block')
    expect(result.sanitizedHtml).toContain('hljs')
    expect(result.sanitizedHtml).toContain('referrerpolicy="no-referrer"')
    expect(result.images).toEqual([
      { src: 'https://blog.example.com/assets/hero.png', alt: 'Hero diagram' },
    ])
    expect(result.hasFootnotes).toBe(true)
    expect(result.readingTimeMinutes).toBeGreaterThanOrEqual(1)
  })
})
