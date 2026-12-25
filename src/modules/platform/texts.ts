import type { RefusalCount } from '#/modules/audit/domain/audit-entry'
import type { ResourceKind } from '#/shared/domain/resources'
import { ofName } from '#/shared/domain/text'
import type { Health } from './domain/watch-list'

const counted = (count: number, one: string, many: string) =>
	`${count} ${count > 1 ? many : one}`

export const texts = {
	title: "Vue d'ensemble",
	organizationCount: (count: number) =>
		counted(count, 'organisation', 'organisations'),
	teamCount: (count: number) => counted(count, 'équipe', 'équipes'),
	serviceCount: (count: number) => counted(count, 'service', 'services'),
	machineCount: (count: number) => counted(count, 'machine', 'machines'),
	health: (health: Health) => {
		switch (health.state) {
			case 'working':
				return 'Tout fonctionne'
			case 'machines-offline':
				return `${counted(health.count, 'machine', 'machines')} hors ligne`
			case 'services-failed':
				return `${counted(health.count, 'service', 'services')} en panne`
			case 'services-unknown':
				return `${counted(health.count, 'service', 'services')} dans un état inconnu`
		}
	},
	loading: 'Chargement de la plateforme',
	failed: "L'état de la plateforme n'est pas arrivé.",
	capacity: {
		loading: 'Chargement de la capacité',
		failed: "La capacité n'est pas arrivée.",
		resources: {
			memory: 'Mémoire',
			cpu: 'Processeur',
			storage: 'Disque',
		} satisfies Record<ResourceKind, string>,
		total: (quantity: string) => `${quantity} au total`,
		used: 'Utilisé',
		granted: 'Accordé, libre',
		free: 'À distribuer',
	},
	units: {
		memory: 'Mémoire, Go',
		cpu: 'Processeur, cœurs',
		storage: 'Disque, Go',
	} satisfies Record<ResourceKind, string>,
	organizations: {
		title: 'Organisations',
		hint: 'Réparti entre les équipes, sur le quota',
		loading: 'Chargement des organisations',
		failed: 'Les organisations ne sont pas arrivées.',
		organization: 'Organisation',
	},
	teams: {
		title: 'Équipes',
		loading: 'Chargement des équipes',
		failed: 'Les équipes ne sont pas arrivées.',
		team: 'Équipe',
		members: 'Membres',
		services: 'Services',
		total: 'Total',
	},
	machines: {
		title: 'Machines',
		machine: 'Machine',
		state: 'État',
		disk: 'Disque',
		online: 'En ligne',
		offline: 'Hors ligne',
		onlineCount: (online: number, total: number) =>
			`${online} sur ${total} en ligne`,
		empty: "Aucune machine n'a rejoint la plateforme.",
	},
	watch: {
		title: 'À surveiller',
		loading: 'Chargement des points à surveiller',
		failed: 'Les points à surveiller ne sont pas arrivés.',
		empty: 'Rien à surveiller.',
		machineOffline: (machine: string) => `${machine} est hors ligne`,
		machineOfflineDetail: 'Sa capacité ne compte plus.',
		serviceFailed: (service: string) => `${service} est en panne`,
		serviceUnknown: (service: string) =>
			`L'état ${ofName(service)} est inconnu`,
		notBackedUp: (service: string) => `${service} n'est pas sauvegardée`,
		quota: (team: string, share: string, resource: ResourceKind) =>
			`${team} a utilisé ${share} de ${
				{ memory: 'sa mémoire', cpu: 'son processeur', storage: 'son disque' }[
					resource
				]
			}`,
		quotaDetail: (used: string, limit: string) => `${used} sur ${limit}`,
		disk: (service: string) => `${service} remplit son disque`,
		diskDetail: (team: string, share: string) => `${team}, ${share} utilisés`,
		refusals: ({ access, limits }: RefusalCount) =>
			access + limits > 1
				? `${access + limits} actions refusées en 24 heures`
				: '1 action refusée en 24 heures',
		refusalsDetail: ({ access, limits }: RefusalCount) =>
			[
				access > 0 && `${access} accès`,
				limits > 0 && counted(limits, 'limite dépassée', 'limites dépassées'),
			]
				.filter(Boolean)
				.join(', '),
	},
	memory: {
		title: 'Mémoire utilisée',
		change: (quantity: string, days: number) => `${quantity} en ${days} jours`,
		today: "Aujourd'hui",
		point: (day: string, quantity: string) => `${day}, ${quantity}`,
		tooShort: 'La courbe apparaîtra demain.',
	},
	services: {
		title: 'Services',
		loading: 'Chargement des services',
		failed: 'Les services ne sont pas arrivés.',
		total: (count: number) => `${count} en tout`,
		kinds: { db: 'Bases', storage: 'Stockages', app: 'Apps' },
	},
} as const
