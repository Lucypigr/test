// Keep GitHub's branch publisher and the Actions artifact on the same build.
import { copyFile, cp, mkdir } from 'node:fs/promises'
await mkdir('assets', { recursive: true })
await copyFile('dist/index.html', 'index.html')
await cp('dist/assets', 'assets', { recursive: true })
await cp('parkside', 'dist/parkside', { recursive: true })
