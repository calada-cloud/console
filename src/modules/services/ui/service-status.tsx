import { cva } from 'class-variance-authority'
import { availabilityOf, diskAlertOf, type Service } from '../domain/service'
import { texts } from '../texts'

const status = cva('flex items-center gap-1.5 text-[13px]', {
	variants: {
		tone: {
			success: 'text-success',
			attention: 'text-attention-ink',
			danger: 'text-danger-ink',
			running: 'text-link',
			unknown: 'text-subtle',
		},
	},
})

const dot = cva('size-[7px] rounded-full', {
	variants: {
		tone: {
			success: 'bg-success',
			attention: 'bg-attention',
			danger: 'bg-danger',
			running: 'bg-primary',
			unknown: 'bg-faint',
		},
	},
})

const percent = new Intl.NumberFormat('fr-FR', { style: 'percent' })

export function ServiceStatus({ service }: { readonly service: Service }) {
	const { tone, label } = statusOf(service)
	return (
		<span className={status({ tone })}>
			<span aria-hidden className={dot({ tone })} />
			{label}
		</span>
	)
}

function statusOf(service: Service) {
	const diskAlert = diskAlertOf(service)
	switch (availabilityOf(service).state) {
		case 'online':
			return diskAlert === undefined
				? ({ tone: 'success', label: texts.online } as const)
				: ({
						tone: 'attention',
						label: texts.diskAlert(percent.format(diskAlert)),
					} as const)
		case 'starting':
			return { tone: 'running', label: texts.starting } as const
		case 'failed':
			return { tone: 'danger', label: texts.failedState } as const
		case 'unknown':
			return { tone: 'unknown', label: texts.unknown } as const
	}
}
