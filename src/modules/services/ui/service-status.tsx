import { formatShare } from '#/shared/domain/resources'
import { availabilityOf, diskAlertOf, type Service } from '../domain/service'
import { texts } from '../texts'
import { StatusLabel } from './status-label'

export function ServiceStatus({ service }: { readonly service: Service }) {
	const { tone, label } = statusOf(service)
	return <StatusLabel tone={tone}>{label}</StatusLabel>
}

function statusOf(service: Service) {
	const diskAlert = diskAlertOf(service)
	switch (availabilityOf(service).state) {
		case 'online':
			return diskAlert === undefined
				? ({ tone: 'success', label: texts.online } as const)
				: ({
						tone: 'attention',
						label: texts.diskAlert(formatShare(diskAlert)),
					} as const)
		case 'starting':
			return { tone: 'running', label: texts.starting } as const
		case 'failed':
			return { tone: 'danger', label: texts.failedState } as const
		case 'unknown':
			return { tone: 'unknown', label: texts.unknown } as const
	}
}
