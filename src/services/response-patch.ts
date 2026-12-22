import { MAX_BODY_BYTES, exceedsBodyLimit } from '@/services/body-limits'
import { applyRequestPatch } from '@/services/request-patch'

/** Only buffer successful JSON documents. In particular, never wait on a stream of events. */
export function canMergeResponse(status: number, contentType: string | null, length: number): boolean {
	return status >= 200 && status < 300 && ![204, 205, 206].includes(status)
		&& length <= MAX_BODY_BYTES
		&& /^(?:application|text)\/(?:[\w.-]+\+)?json$/i.test((contentType ?? '').split(';')[0].trim())
}

/** Fail open on malformed, oversized or excessively deep documents. */
export function mergeResponseBody(original: string, patch: string): string | null {
	if (!original.trim() || exceedsBodyLimit(original) || exceedsBodyLimit(patch)) return null
	try {
		const merged = applyRequestPatch(original, { mode: 'merge', body: patch })
		return merged !== null && !exceedsBodyLimit(merged) ? merged : null
	} catch {
		return null
	}
}
