import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { describeCatalogPort } from './catalog-port.contract'
import { createMemoryCatalog } from './memory-catalog'

describeCatalogPort('memory', () =>
	createMemoryCatalog({ sandbox: createInstantSandbox() }),
)
