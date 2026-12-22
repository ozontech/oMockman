import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { unzipSync } from 'fflate'
import { expect, it } from 'vitest'

it('stores the v2.5.0 docs chunk verbatim and still compresses larger scripts (#24)', () => {
	// Keep the fixture under the project so the copied packer resolves the installed fflate.
	const root = mkdtempSync(join(process.cwd(), '.pack-test-'))
	try {
		mkdirSync(join(root, 'scripts'))
		copyFileSync('scripts/pack.mjs', join(root, 'scripts/pack.mjs'))
		writeFileSync(join(root, 'package.json'), '{"version":"test"}')
		const source = join(root, 'dist/chrome')
		mkdirSync(join(source, 'js'), { recursive: true })
		writeFileSync(join(source, 'manifest.json'), '{}')
		// In the affected release DEFLATE turned these 70 bytes into exactly 70 bytes.
		const docs = 'const o="https://github.com/ozontech/oMockman#readme";export{o as D};\n'
		const panel = 'console.log("panel");\n'.repeat(100)
		writeFileSync(join(source, 'js/docs.js'), docs)
		writeFileSync(join(source, 'js/panel.js'), panel)
		execFileSync(process.execPath, ['scripts/pack.mjs', 'chrome'], { cwd: root })

		const methods = new Map<string, number>()
		const files = unzipSync(readFileSync(join(root, 'release/omockman-chrome-vtest.zip')), {
			filter(entry) {
				methods.set(entry.name, entry.compression)
				return true
			},
		})
		expect(methods.get('js/docs.js')).toBe(0)
		expect(methods.get('js/panel.js')).toBe(8)
		expect(Buffer.from(files['js/docs.js']).toString()).toBe(docs)
		expect(Buffer.from(files['js/panel.js']).toString()).toBe(panel)
	} finally {
		rmSync(root, { recursive: true, force: true })
	}
})
