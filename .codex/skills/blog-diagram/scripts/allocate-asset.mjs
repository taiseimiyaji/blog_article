import { mkdirSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { articleAssets, assetName, images } from './validate-assets.mjs'

try {
  const [, , dir, ext = 'svg'] = process.argv
  if (!['svg', 'png'].includes(ext)) throw Error('Expected svg or png')
  const { assets, files, markdown } = articleAssets(dir)
  const referenced = Array.from(images(markdown), ({ src }) => basename(src))
  const last = Math.max(0, ...files.concat(referenced).map(name => Number(name.match(assetName)?.[1] ?? 0)))
  if (last >= 999) throw Error('No free number after 999')
  const name = String(last + 1).padStart(3, '0') + '.' + ext
  mkdirSync(assets, { recursive: true })
  writeFileSync(join(assets, name), '', { flag: 'wx' })
  console.log('./assets/' + name)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
