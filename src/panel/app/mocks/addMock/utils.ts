import { safeNumberInt } from '@/services/number'
import { isJsonValid } from '@/services/json'
import type { IMockResponse, IMockResponseRaw } from '@/interface/mock'
import { MethodEnum } from '@/interface/network'
import { coerceRequestPatch, requestPatchProblem } from '@/services/request-patch'
import { appliesAnything, resolveMockApply } from '@/services/mock-apply'

export { isJsonValid }

export function buildMockPayload(values: IMockResponseRaw): IMockResponse {
	return {
		id: values.id as string,
		name: values.name ?? '',
		url: values.url ?? '',
		openApiUrl: values.openApiUrl?.trim() ? values.openApiUrl.trim() : undefined,
		method: (values.method as MethodEnum) ?? MethodEnum.GET,
		status: safeNumberInt(String(values.status)) ?? 200,
		delay: values.delay == null ? undefined : (safeNumberInt(String(values.delay)) ?? undefined),
		active: values.active ?? true,
		response: values.response ?? '',
		// updateMocks overlays the old record. An explicit undefined clears a previously saved merge.
		responseMode: values.responseMode,
		headers: Array.isArray(values.headers) ? values.headers : [],
		description: values.description ?? '',
		...(typeof values.createdOn === 'number' ? { createdOn: values.createdOn } : {}),
		dynamic: values.dynamic ?? false,
		collectionId: values.collectionId ?? null,
		requestPatch: coerceRequestPatch(values.requestPatch),
		apply: resolveMockApply(values),
	}
}

type FormIssue = 'pane_applyNothing' | 'mock_invalidDelay'
	| 'mock_invalidStatus' | 'mock_missingBody' | 'mock_invalidRequest'
	| 'pane_requestPatchTooLarge' | 'pane_requestPatchInvalidJson' | 'pane_requestPatchNotObject' | 'pane_emptyMerge'
	| { headerRow: number }

/** Show errors for enabled parts even when their tabs are hidden. */
export function addMockFormIssues(values: IMockResponseRaw): FormIssue[] {
	const apply = resolveMockApply(values)
	const issues: FormIssue[] = []
	if (!appliesAnything(apply)) issues.push('pane_applyNothing')
	if (values.delay !== undefined && safeNumberInt(String(values.delay)) == null) issues.push('mock_invalidDelay')
	if (apply.responseBody) {
		const body = values.response ?? ''
		const merge = values.responseMode === 'merge'
		if (!merge && !values.status) issues.push('mock_invalidStatus')
		if (!merge && values.responseTooLargeBytes != null && !body.trim()) issues.push('mock_missingBody')
		const problem = requestPatchProblem({ mode: merge ? 'merge' : 'replace', body })
		if (problem === 'too_large') issues.push('pane_requestPatchTooLarge')
		if (problem === 'invalid_json') issues.push('pane_requestPatchInvalidJson')
		if (merge && /^\s*\{\s*\}\s*$/.test(body)) issues.push('pane_emptyMerge')
		if (problem === 'not_object') issues.push('pane_requestPatchNotObject')
	}
	// A named HTTP header may legitimately have an empty value, including in captured responses.
	if (apply.responseHeaders && Array.isArray(values.headers)) {
		const index = values.headers.findIndex((header) => !header.name?.trim())
		if (index >= 0) issues.push({ headerRow: index + 1 })
	}
	if (apply.requestBody && (!values.requestPatch || requestPatchProblem(values.requestPatch))) issues.push('mock_invalidRequest')
	return issues
}

export function isAddMockFormValid(values: IMockResponseRaw, issues = addMockFormIssues(values)): boolean {
	return Boolean(values.name?.trim() && values.url?.trim()) && !issues.length
}
