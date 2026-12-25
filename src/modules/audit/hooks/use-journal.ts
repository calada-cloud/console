import {
	keepPreviousData,
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { usePorts } from '#/app/use-ports'
import { withArrivals } from '../domain/arrivals'
import type { AuditFilter } from '../domain/audit.port'
import type { AuditEntry } from '../domain/audit-entry'
import { auditQueries } from './audit-queries'

export function useAuditSummary(filter: AuditFilter) {
	return useQuery({
		...auditQueries.summary(usePorts().audit, filter),
		placeholderData: keepPreviousData,
	})
}

export function useAuditEntries(
	filter: AuditFilter,
	openEntry: string | undefined,
	arrivals: readonly AuditEntry[],
) {
	const pages = useInfiniteQuery({
		...auditQueries.entries(usePorts().audit, filter, openEntry),
		placeholderData: keepPreviousData,
	})
	const { data, isPlaceholderData } = pages
	const entries = useMemo(
		() =>
			data &&
			withArrivals(
				isPlaceholderData ? [] : arrivals,
				data.pages.flatMap((page) => page.entries),
			),
		[data, isPlaceholderData, arrivals],
	)
	return { ...pages, data: entries }
}

export function useExport() {
	const { audit } = usePorts()
	return useMutation({
		mutationFn: (filter: AuditFilter) => audit.every(filter),
	})
}

type LiveState = 'off' | 'on' | 'lost'

const none: readonly AuditEntry[] = []

/** What happens while one watches. A new filter starts from nothing. */
export function useLiveEntries(filter: AuditFilter) {
	const { audit } = usePorts()
	const queryClient = useQueryClient()
	const [state, setState] = useState<LiveState>('off')
	const [received, setReceived] = useState({ filter, entries: none })

	useEffect(() => {
		if (state !== 'on') return
		const { queryKey: summaryKey } = auditQueries.summary(audit, filter)
		return audit.follow(filter.query, {
			onEntry: (entry) => {
				setReceived((current) => ({
					filter,
					entries: [
						entry,
						...(current.filter === filter ? current.entries : none),
					],
				}))
				void queryClient.invalidateQueries({ queryKey: summaryKey })
			},
			onLost: () => setState('lost'),
		})
	}, [state, filter, audit, queryClient])

	const toggle = () => {
		if (state !== 'on')
			void queryClient.invalidateQueries({
				queryKey: auditQueries.entries(audit, filter, undefined).queryKey,
			})
		setState(state === 'on' ? 'off' : 'on')
	}

	return {
		state,
		toggle,
		entries: received.filter === filter ? received.entries : none,
	}
}
