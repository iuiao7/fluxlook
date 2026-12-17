import DOMPurify from 'dompurify'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import go from 'highlight.js/lib/languages/go'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import markdown from 'highlight.js/lib/languages/markdown'
import python from 'highlight.js/lib/languages/python'
import rust from 'highlight.js/lib/languages/rust'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'

hljs.registerLanguage('bash', bash)
hljs.registerLanguage('sh', bash)
hljs.registerLanguage('css', css)
hljs.registerLanguage('go', go)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('js', javascript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('markdown', markdown)
hljs.registerLanguage('md', markdown)
hljs.registerLanguage('python', python)
hljs.registerLanguage('py', python)
hljs.registerLanguage('rust', rust)
hljs.registerLanguage('rs', rust)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('ts', typescript)
hljs.registerLanguage('html', xml)
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('vue', xml)
hljs.registerLanguage('yaml', yaml)
hljs.registerLanguage('yml', yaml)

/** Image item extracted from sanitized article content for the ImageLightbox. */
export interface ArticleImage {
  src: string
  alt: string
}

/** Processed article payload ready for rendering in `ReaderCanvas`. */
export interface ProcessedArticle {
  sanitizedHtml: string
  readingTimeMinutes: number
  images: ArticleImage[]
  hasFootnotes: boolean
}

function resolveAgainstBase(rawUrl: string, baseUrl?: string): string {
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('data:')) {
    return trimmed
  }
  if (!baseUrl) return trimmed
  try {
    return new URL(trimmed, baseUrl).toString()
  } catch {
    return trimmed
  }
}

/**
 * Estimates reading time in minutes using both CJK character count and Latin word count.
 */
function estimateReadingMinutes(text: string): number {
  const cleaned = text.trim()
  if (!cleaned) return 1
  const cjkChars = (cleaned.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) ?? []).length
  const latinWords = cleaned
    .replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length
  const minutes = cjkChars / 350 + latinWords / 220
  return Math.max(1, Math.round(minutes))
}

const FORBIDDEN_TAGS = 'script, style, iframe, object, embed, form, input, button, link, meta, base'

function isSafeUrl(rawUrl: string, attrName: 'href' | 'src' | 'xlink:href' | 'poster' | 'action'): boolean {
  const normalized = rawUrl.replace(/[\u0000-\u0020]+/g, '').toLowerCase()
  if (!normalized || normalized.startsWith('#') || normalized.startsWith('/')) {
    return true
  }
  if (
    normalized.startsWith('http:') ||
    normalized.startsWith('https:') ||
    ((attrName === 'href' || attrName === 'xlink:href') &&
      (normalized.startsWith('mailto:') || normalized.startsWith('tel:')))
  ) {
    return true
  }
  if ((attrName === 'src' || attrName === 'poster') && normalized.startsWith('data:image/')) {
    return true
  }
  return !/^[a-z][a-z0-9+.-]*:/i.test(normalized)
}

function isSafeSrcset(rawSrcset: string): boolean {
  const candidates = rawSrcset.split(',').map((part) => part.trim().split(/\s+/)[0] ?? '')
  return candidates.every((candidate) => !candidate || isSafeUrl(candidate, 'src'))
}

function getPurifier() {
  if (DOMPurify.isSupported) return DOMPurify
  if (typeof window !== 'undefined') return DOMPurify(window)
  return DOMPurify
}

/**
 * Sanitizes external RSS HTML using DOMPurify plus a strict DOM defense-in-depth pass,
 * resolves relative URLs, adds safe attributes on external links, highlights fenced code blocks,
 * marks zoomable images, detects footnotes, and computes reading time.
 *
 * @param rawHtml - Untrusted HTML string from a feed or scraper.
 * @param baseUrl - Canonical article URL used to resolve relative links/images.
 * @returns Sanitized HTML plus extracted metadata.
 */
export function processArticleHtml(rawHtml: string, baseUrl?: string): ProcessedArticle {
  const purifier = getPurifier()
  const cleanHtml = purifier.sanitize(rawHtml, {
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button'],
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick', 'onmouseover', 'onfocus'],
    ADD_ATTR: ['target', 'rel', 'referrerpolicy', 'data-zoomable', 'data-code-index'],
  })

  if (typeof DOMParser === 'undefined') {
    return {
      sanitizedHtml: cleanHtml,
      readingTimeMinutes: 1,
      images: [],
      hasFootnotes: false,
    }
  }

  const doc = new DOMParser().parseFromString(cleanHtml, 'text/html')

  // Defense-in-depth DOM sanitization pass (protects even in non-browser DOM implementations)
  for (const forbidden of doc.querySelectorAll(FORBIDDEN_TAGS)) {
    forbidden.remove()
  }
  for (const el of doc.body.querySelectorAll('*')) {
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on') || name === 'style' || name === 'srcdoc' || name === 'formaction') {
        el.removeAttribute(attr.name)
      }
      if (
        (name === 'href' ||
          name === 'src' ||
          name === 'xlink:href' ||
          name === 'poster' ||
          name === 'action') &&
        !isSafeUrl(attr.value, name)
      ) {
        el.removeAttribute(attr.name)
      }
      if (name === 'srcset' && !isSafeSrcset(attr.value)) {
        el.removeAttribute(attr.name)
      }
    }
  }

  // Normalize links: keep internal footnote anchors in-page, enforce noopener on external links
  const links = doc.querySelectorAll('a[href]')
  let hasFootnotes = doc.querySelector('.footnote, .footnotes, [role="doc-endnotes"], sup a[href^="#"]') !== null

  for (const link of links) {
    const href = link.getAttribute('href') ?? ''
    if (href.startsWith('#')) {
      hasFootnotes = true
      continue
    }
    const resolved = resolveAgainstBase(href, baseUrl)
    link.setAttribute('href', resolved)
    link.setAttribute('target', '_blank')
    link.setAttribute('rel', 'noopener noreferrer')
  }

  // Extract images & resolve relative paths
  const images: ArticleImage[] = []
  for (const img of doc.querySelectorAll('img')) {
    const rawSrc = img.getAttribute('src') ?? ''
    const resolvedSrc = resolveAgainstBase(rawSrc, baseUrl)
    if (!resolvedSrc) continue
    const alt = img.getAttribute('alt') ?? ''
    img.setAttribute('src', resolvedSrc)
    img.setAttribute('loading', 'lazy')
    img.setAttribute('referrerpolicy', 'no-referrer')
    img.setAttribute('data-zoomable', 'true')
    images.push({ src: resolvedSrc, alt })
  }

  // Highlight code blocks and wrap them with a copy-button container
  for (const pre of doc.querySelectorAll('pre')) {
    const codeEl = pre.querySelector('code')
    if (codeEl) {
      const langClass = Array.from(codeEl.classList).find((cls) => cls.startsWith('language-'))
      const lang = langClass?.replace('language-', '') ?? ''
      const rawCode = codeEl.textContent ?? ''
      try {
        const highlighted =
          lang && hljs.getLanguage(lang)
            ? hljs.highlight(rawCode, { language: lang }).value
            : hljs.highlightAuto(rawCode).value
        codeEl.innerHTML = highlighted
        codeEl.classList.add('hljs')
      } catch {
        codeEl.classList.add('hljs')
      }
    }

    const wrapper = doc.createElement('div')
    wrapper.className = 'flux-code-block'
    pre.parentNode?.insertBefore(wrapper, pre)
    wrapper.appendChild(pre)
  }

  const plainText = doc.body.textContent ?? ''

  return {
    sanitizedHtml: doc.body.innerHTML,
    readingTimeMinutes: estimateReadingMinutes(plainText),
    images,
    hasFootnotes,
  }
}
