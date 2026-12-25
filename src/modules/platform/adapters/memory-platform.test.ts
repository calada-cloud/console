import { describe, expect, it } from 'vitest'
import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { totalQuota } from '#/modules/quotas/domain/quota'
import { countByKind } from '#/modules/services/domain/service'
import { parseResources, sumResources } from '#/shared/domain/resources'
import { describePlatformPort } from './platform-port.contract'

describePlatformPort(
	'memory',
	() => createMemoryPorts(createInstantSandbox()).platform,
)

describe('platform in memory', () => {
	it('agrees with the teams and their services', async () => {
		const { platform, quotas, services } = createMemoryPorts(
			createInstantSandbox(),
		)

		const { machines, memoryHistory } = await platform.get()
		const { used, limit } = totalQuota(
			(await quotas.everyOrganization())
				.flatMap(({ teams }) => teams)
				.map(({ quota }) => quota),
		)

		expect(used).toEqual(
			parseResources({ memory: '144Gi', cpu: '58', storage: '5200Gi' }),
		)
		expect(limit).toEqual(
			parseResources({ memory: '224Gi', cpu: '104', storage: '10500Gi' }),
		)
		expect(sumResources(machines.map((machine) => machine.used))).toEqual(used)
		expect(memoryHistory.at(-1)?.used).toBe(used.memory)
		expect(
			countByKind((await services.everywhere()).map(({ service }) => service)),
		).toEqual({ db: 11, storage: 7, app: 17 })
	})
})
