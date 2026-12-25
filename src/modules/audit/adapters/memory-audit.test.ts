import { describe, expect, it, vi } from 'vitest'
import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { projectId, teamId } from '#/shared/domain/identifiers'
import { parseQuery } from '../domain/audit-query'
import { describeAuditPort } from './audit-port.contract'

describeAuditPort('memory', () => {
	const { audit, quotas } = createMemoryPorts(createInstantSandbox())
	return {
		port: audit,
		project: projectId('boutique'),
		act: () => quotas.setRule(teamId('interne'), 'db', 'free'),
	}
})

describe('audit in memory', () => {
	it('says when the link breaks', async () => {
		const sandbox = createInstantSandbox()
		const { audit } = createMemoryPorts(sandbox)
		sandbox.setNetwork('failing')
		const onLost = vi.fn()

		audit.follow({ query: parseQuery('') }, { onEntry: vi.fn(), onLost })

		await vi.waitFor(() => expect(onLost).toHaveBeenCalledOnce())
	})
})
