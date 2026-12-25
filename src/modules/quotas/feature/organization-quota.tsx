import { capacityOf } from '#/modules/platform/domain/platform'
import { usePlatform } from '#/modules/platform/hooks/use-platform'
import { isInfra } from '#/modules/session/domain/session'
import { useSession } from '#/modules/session/hooks/use-session'
import type { OrganizationId } from '#/shared/domain/identifiers'
import { type Resources, resourceKinds } from '#/shared/domain/resources'
import { gather, Loadable, type Loading } from '#/shared/ui/loadable'
import { Section } from '#/shared/ui/section'
import { Skeleton } from '#/shared/ui/skeleton'
import {
	type OrganizationQuota as OrganizationQuotaShare,
	remaining,
	sharedOut,
	toDistribute,
} from '../domain/quota'
import {
	useEveryOrganizationQuota,
	useOrganizationQuota,
} from '../hooks/use-quota'
import { useSetOrganizationLimit } from '../hooks/use-quota-changes'
import { texts } from '../texts'
import { QuotaGauges, QuotaGaugesSkeleton } from '../ui/quota-gauges'
import { LimitEditor } from './limit-editor'

interface OrganizationQuotaProps {
	readonly organization: OrganizationId
}

/** The infra team sets it, the others read it. */
export function OrganizationQuota({ organization }: OrganizationQuotaProps) {
	const quota = useOrganizationQuota(organization)
	return (
		<Section title={texts.editor.title} hint={texts.organization.hint}>
			{isInfra(useSession()) ? (
				<EditedQuota quota={quota} />
			) : (
				<ReadQuota quota={quota} />
			)}
		</Section>
	)
}

interface LoadingQuotaProps {
	readonly quota: Loading<OrganizationQuotaShare>
}

function EditedQuota({ quota }: LoadingQuotaProps) {
	const organizations = useEveryOrganizationQuota()
	const platform = usePlatform()
	const editable = gather(
		[quota, organizations, platform],
		quota.data &&
			organizations.data &&
			platform.data && {
				quota: quota.data,
				free: toDistribute(
					capacityOf(platform.data.machines),
					organizations.data.map(({ limit }) => limit),
				),
			},
	)
	return (
		<Loadable
			source={editable}
			texts={texts}
			skeleton={<Skeleton className="h-[124px]" />}
		>
			{(loaded) => <OrganizationQuotaEditor {...loaded} />}
		</Loadable>
	)
}

interface OrganizationQuotaEditorProps {
	readonly quota: OrganizationQuotaShare
	/** What the platform can still give. */
	readonly free: Resources
}

function OrganizationQuotaEditor({
	quota,
	free,
}: OrganizationQuotaEditorProps) {
	const setLimit = useSetOrganizationLimit(quota.organization)
	return (
		<>
			{hasNothing(quota) && (
				<p className="mb-3.5 text-[14px] text-muted">
					{texts.organization.nothingForInfra}
				</p>
			)}
			<LimitEditor
				allowance={sharedOut(quota)}
				free={free}
				wording={texts.organization}
				setLimit={setLimit}
			/>
		</>
	)
}

function ReadQuota({ quota }: LoadingQuotaProps) {
	return (
		<Loadable source={quota} texts={texts} skeleton={<QuotaGaugesSkeleton />}>
			{(loaded) => {
				if (hasNothing(loaded))
					return (
						<p className="text-[14px] text-muted">
							{texts.organization.nothing}
						</p>
					)
				const shared = sharedOut(loaded)
				return (
					<>
						<QuotaGauges
							allowance={shared}
							left={(kind) =>
								texts.organization.left(kind, remaining(shared, kind))
							}
							taken={(kind) =>
								texts.organization.shared(
									kind,
									shared.used[kind],
									shared.limit[kind],
								)
							}
						/>
						<p className="mt-4 text-[13px] text-muted">
							{texts.organization.contact}
						</p>
					</>
				)
			}}
		</Loadable>
	)
}

function hasNothing({ limit }: OrganizationQuotaShare): boolean {
	return resourceKinds.every((kind) => limit[kind] === 0)
}
