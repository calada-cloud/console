export const databaseExample = {
	availability: 'available',
	id: 'database',
	category: 'data',
	title: 'Base de données',
	summary: 'PostgreSQL 17 ou 18',
	keywords: ['sql', 'postgres', 'table'],
	suggestedName: 'commandes-db',
	sizes: {
		small: { cpu: '1', memory: '2Gi', storage: '20Gi' },
		medium: { cpu: '2', memory: '4Gi', storage: '50Gi' },
		large: { cpu: '4', memory: '16Gi', storage: '200Gi' },
	},
	fields: [
		{
			type: 'choice',
			path: '/version',
			label: 'Version',
			initial: '18',
			options: [
				{ value: '18', label: 'PostgreSQL 18' },
				{ value: '17', label: 'PostgreSQL 17' },
			],
		},
		{
			type: 'toggle',
			path: '/backupSettings/enabled',
			label: 'Sauvegarde chaque nuit',
			hint: 'gardée 14 jours',
			initial: true,
			dailyAtUtcHour: 3,
		},
	],
}

export const catalogExample = { items: [databaseExample] }
