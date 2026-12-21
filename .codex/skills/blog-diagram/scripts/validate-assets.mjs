import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const assetName = /^(?!000\.)(\d{3})\.(svg|png)$/

export function articleAssets(input) {
  const root = resolve('Article')
  const dir = resolve(input ?? '')
  if (dirname(dir) !== root || basename(dir).toLowerCase() === 'note' ||
      realpathSync(dir) !== join(realpathSync(root), basename(dir)) ||
      !lstatSync(join(dir, 'index.md')).isFile()) {
    throw Error('Specify Article/<slug> containing index.md')
  }
  const assets = join(dir, 'assets')
  let files = []
  try {
    if (!lstatSync(assets).isDirectory()) throw Error('Expected a local assets directory')
    files = readdirSync(assets)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  return { assets, files, markdown: readFileSync(join(dir, 'index.md'), 'utf8') }
}

// Only renderable inline images in the skill's Markdown convention.
export function* images(markdown) {
  let fence
  for (const line of markdown.split(/\r?\n/)) {
    if (fence) {
      if (fence.test(line)) fence = null
      continue
    }
    const marker = line.match(/^ {0,3}(\x60{3,}|~{3,})/)?.[1]
    if (marker) fence = new RegExp('^ {0,3}' + marker[0] + '{' + marker.length + ',}\\s*$')
    if (fence || /^(?:    |\t)/.test(line)) continue
    for (const [, alt, src] of line.replace(/\x60+.*?\x60+/g, '').matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)) {
      if (/^(?:\.{0,2}\/)*assets\//.test(src)) yield { alt, src }
    }
  }
}

function validate(dir) {
  const { assets, files, markdown } = articleAssets(dir)
  const errors = []
  const used = new Set()
  for (const { alt, src } of images(markdown)) {
    if (!alt.trim()) errors.push('Missing alt: ' + src)
    if (src !== './assets/' + basename(src) || !files.includes(basename(src))) {
      errors.push('Invalid or missing image: ' + src)
    }
    used.add(basename(src))
  }
  const numbers = new Set()
  for (const file of files) {
    const match = file.match(assetName)
    if (!match || !lstatSync(join(assets, file)).isFile()) {
      errors.push('Invalid asset: ' + file)
      continue
    }
    if (numbers.has(match[1])) errors.push('Duplicate number: ' + match[1])
    numbers.add(match[1])
    if (!used.has(file)) errors.push('Unused: ' + file)
    const data = readFileSync(join(assets, file))
    if (match[2] === 'png') {
      if (data.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') errors.push('Invalid PNG: ' + file)
    } else {
      const svg = data.toString()
      if (!/<svg\b[^>]*\bviewBox=/.test(svg) || !/<title(\s[^>]*)?>[^<]+<\/title>/.test(svg) ||
          !/<\/svg>\s*$/.test(svg) || /<(script|foreignObject)\b|\son\w+=|\bhref=["'](?!#)/i.test(svg)) {
        errors.push('Check SVG structure or external content: ' + file)
      }
    }
  }
  if (errors.length) throw Error(errors.join('\n'))
  console.log('OK: ' + files.length + ' assets')
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    validate(process.argv[2])
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
