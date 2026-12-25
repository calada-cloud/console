import { revalidateLogic, useForm } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { blockingResource } from '#/modules/quotas/domain/quota'
import { useAdjustableTeam } from '#/modules/quotas/hooks/use-adjustable-team'
import { useQuota } from '#/modules/quotas/hooks/use-quota'
import { texts as quotaTexts } from '#/modules/quotas/texts'
import { QuotaEffect } from '#/modules/quotas/ui/quota-effect'
import type { Project } from '#/modules/session/domain/session'
import { parseServiceName, type ServiceName } from '#/shared/domain/identifiers'
import { formatDayAndZonedTime } from '#/shared/domain/moment'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import { Loadable } from '#/shared/ui/loadable'
import { Section } from '#/shared/ui/section'
import { Skeleton } from '#/shared/ui/skeleton'
import { TextInput } from '#/shared/ui/text-input'
import { NameTaken } from '../domain/create-service'
import { suggestedCopyName } from '../domain/restore'
import type { Database } from '../domain/service'
import { useRestoreBackup } from '../hooks/use-service-changes'
import { creationProblem, nameProblem } from '../problems'
import { texts } from '../texts'
import { NightPicker } from '../ui/night-picker'

interface RestoreBackupProps {
	readonly project: Project
	readonly source: Database
	readonly backups: readonly Date[]
}

export function RestoreBackup({
	project,
	source,
	backups,
}: RestoreBackupProps) {
	const [chosen, setChosen] = useState<Date>()
	const [copy, setCopy] = useState<ServiceName>()
	const backupAt = chosen ?? backups.at(-1)

	if (!backupAt)
		return (
			<Section title={texts.restore.title}>
				<p className="squircle rounded-[14px] bg-tile p-4 text-[14px] text-soft">
					{texts.restore.empty}
				</p>
			</Section>
		)

	const effect = (
		<>
			{texts.restore.effect(formatDayAndZonedTime(backupAt))}{' '}
			<strong className="font-semibold text-foreground">
				{texts.restore.untouched(source.name)}
			</strong>
		</>
	)

	return (
		<Section
			title={texts.restore.title}
			hint={texts.restore.hint(backups.length)}
		>
			<div className="squircle rounded-[14px] bg-tile p-4">
				<NightPicker
					backups={backups}
					selected={backupAt}
					onSelect={setChosen}
				/>
				<div className="mt-4 flex flex-wrap items-center justify-between gap-3">
					<p className="min-w-0 flex-[1_1_280px] text-[14px] text-soft leading-normal">
						{effect}
					</p>
					<Dialog
						trigger={
							<button type="button" className={button()}>
								{texts.restore.open}
							</button>
						}
						title={texts.restore.dialogTitle(source.name)}
						description={effect}
					>
						{(close) => (
							<RestoreForm
								project={project}
								source={source}
								backupAt={backupAt}
								onRestored={(name) => {
									setCopy(name)
									close()
								}}
							/>
						)}
					</Dialog>
				</div>
				<div role="status">
					{copy && (
						<p className="mt-4 rounded-[10px] bg-surface p-3.5 text-[14px] leading-normal">
							<strong className="font-semibold">
								{texts.restore.started(copy)}
							</strong>{' '}
							<Link
								to="/projects/$project/services/$name"
								params={{ project: project.id, name: copy }}
								className="font-medium text-link underline-offset-2 hover:underline"
							>
								{texts.restore.openCopy}
							</Link>
						</p>
					)}
				</div>
			</div>
		</Section>
	)
}

interface RestoreFormProps {
	readonly project: Project
	readonly source: Database
	readonly backupAt: Date
	readonly onRestored: (name: ServiceName) => void
}

function RestoreForm({
	project,
	source,
	backupAt,
	onRestored,
}: RestoreFormProps) {
	const quota = useQuota(project.team.id)
	const adjustableTeam = useAdjustableTeam(project)
	const restore = useRestoreBackup(project, source.name)

	const form = useForm({
		defaultValues: { name: suggestedCopyName(source.name) },
		validationLogic: revalidateLogic(),
		listeners: {
			onChange: () => {
				if (!restore.isPending) restore.reset()
			},
		},
		onSubmit: ({ value }) => {
			const name = parseServiceName(value.name)
			if (!name || restore.isPending) return
			restore.mutate({ name, backupAt }, { onSuccess: () => onRestored(name) })
		},
	})

	const blocked =
		quota.data !== undefined &&
		blockingResource(quota.data, source.resources) !== undefined

	return (
		<form
			noValidate
			onSubmit={(event) => {
				event.preventDefault()
				void form.handleSubmit()
			}}
		>
			<form.Field
				name="name"
				validators={{ onDynamic: ({ value }) => nameProblem(value) }}
			>
				{({ state, name, handleChange }) => (
					<TextInput
						name={name}
						label={texts.restore.name}
						hint={texts.restore.nameHint}
						value={state.value}
						error={
							restore.error instanceof NameTaken
								? texts.errors.nameTaken[restore.error.by]
								: state.meta.errors[0]
						}
						onChange={handleChange}
					/>
				)}
			</form.Field>
			<section
				aria-label={quotaTexts.effect.title}
				className="squircle mt-5 rounded-[14px] bg-tile p-4 text-[13px]"
			>
				<Loadable
					source={quota}
					texts={quotaTexts}
					skeleton={<Skeleton className="h-[184px]" />}
				>
					{(loaded) => (
						<QuotaEffect
							quota={loaded}
							added={source.resources}
							adjustableTeam={adjustableTeam}
						/>
					)}
				</Loadable>
			</section>
			<DialogActions
				error={
					restore.error && !(restore.error instanceof NameTaken)
						? creationProblem(restore.error)
						: undefined
				}
			>
				<button
					type="submit"
					disabled={blocked}
					aria-disabled={blocked || restore.isPending}
					className={button()}
				>
					{submitText(blocked, restore.isPending)}
				</button>
			</DialogActions>
		</form>
	)
}

function submitText(blocked: boolean, pending: boolean): string {
	if (blocked) return texts.quotaBlocked
	return pending ? texts.restore.pending : texts.restore.submit
}
