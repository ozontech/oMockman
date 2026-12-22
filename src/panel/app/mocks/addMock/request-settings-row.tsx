import React from 'react'
import { Form } from 'semantic-ui-react'

import { MethodToggle } from './controls'
import s from './request-settings-row.module.scss'

import { useGlobalStore } from '@/panel/app/store'
import { safeNumberInt } from '@/services/number'
import type { IMockResponseRaw } from '@/interface/mock'
import type { MethodEnum } from '@/interface/network'
import { parsePositiveIntFromInput } from '@/services/helper'

export const RequestSettingsRow: React.FC<{
	isDark: boolean
	method: MethodEnum
	onMethodChange: (m: MethodEnum) => void
	statusInput: string
	onStatusInputChange: (raw: string, parsed?: number) => void
	delay: IMockResponseRaw['delay']
	onDelayChange: (val: IMockResponseRaw['delay']) => void
	/** Set when the status is not mocked; the text says why. */
	statusDisabledReason?: string
}> = ({ isDark, method, onMethodChange, statusInput, onStatusInputChange, delay, onDelayChange, statusDisabledReason }) => {
	const t = useGlobalStore((s) => s.t)
	return (
		<Form.Group className={s.row}>
			<MethodToggle
				method={method}
				onChange={onMethodChange}
				isDark={isDark}
			/>
			<Form.Field className={statusDisabledReason ? s.serverStatus : s.fixed80} title={statusDisabledReason}>
				<Form.Input
					className={['compact-number', isDark ? s.darkInput : ''].filter(Boolean).join(' ')}
					required={!statusDisabledReason}
					disabled={Boolean(statusDisabledReason)}
					type="text"
					inputMode="numeric"
					pattern="[0-9]*"
					label={t.mock_statusLabel}
					placeholder="200"
					value={statusDisabledReason ? t.pane_server : statusInput}
					onChange={(e) => {
						const raw = e.currentTarget?.value ?? ''
						const next = raw.replace(/\D+/g, '').slice(0, 3)
						const parsed = next === '' ? undefined : (safeNumberInt(next) ?? undefined)
						onStatusInputChange(next, parsed)
					}}
					style={{ width: '100%' }}
					data-testid="mock-status-input"
				/>
			</Form.Field>
			<Form.Field className={s.fixed80}>
				<Form.Input
					className={['compact-number', isDark ? s.darkInput : ''].filter(Boolean).join(' ')}
					type="text"
					inputMode="numeric"
					pattern="[0-9]*"
					label={t.mocks_colDelay}
					placeholder=""
					value={delay ?? ''}
					onChange={(_, data) => onDelayChange(parsePositiveIntFromInput(data.value))}
					style={{ width: '100%' }}
					data-testid="mock-delay-input"
				/>
			</Form.Field>
		</Form.Group>
	)
}

