import { revalidateLogic, useForm, useSelector } from '@tanstack/react-form'
import { Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { useRef } from 'react'
import { blockingResource, withoutService } from '#/modules/quotas/domain/quota'
import { useQuota } from '#/modules/quotas/hooks/use-quota'
import { texts as quotaTexts } from '#/modules/quotas/texts'
import { QuotaEffect } from '#/modules/quotas/ui/quota-effect'
import {
	NameTaken,
	QuotaExceeded,
} from '#/modules/services/domain/create-service'
import { useCreateService } from '#/modules/services/hooks/use-create-service'
import type { Project } from '#/modules/session/domain/session'
import { Forbidden } from '#/shared/domain/errors'
import { parseServiceName } from '#/shared/domain/identifiers'
import { button } from '#/shared/ui/button-styles'
import { Loadable } from '#/shared/ui/loadable'
import { Page } from '#/shared/ui/page'
import { RaisedIcon } from '#/shared/ui/raised-icon'
import { Skeleton } from '#/shared/ui/skeleton'
import { TextInput } from '#/shared/ui/text-input'
import {
	type AvailableEntry,
	type CatalogField,
	initialSettings,
	type Settings,
	type SizeId,
} from '../domain/catalog'
import { texts } from '../texts'
import { CreatedMessage } from '../ui/created-message'
import { SettingControl } from '../ui/setting-control'
import { SizePicker } from '../ui/size-picker'

interface FormValues {
	readonly name: string
	readonly size: SizeId
	readonly settings: Settings
}

interface ConfigureServiceProps {
	readonly project: Project
	readonly entry: AvailableEntry
}

export function ConfigureService({ project, entry }: ConfigureServiceProps) {
	const formElement = useRef<HTMLFormElement>(null)
	const quota = useQuota(project.team.id)
	const create = useCreateService(project)

	const focusField = (name: string) => {
		const field = formElement.current?.elements.namedItem(name)
		if (field instanceof HTMLElement) field.focus()
	}

	const defaultValues: FormValues = {
		name: entry.suggestedName,
		size: 'medium',
		settings: initialSettings(entry.fields),
	}
	const form = useForm({
		defaultValues,
		validationLogic: revalidateLogic(),
		listeners: {
			onChange: () => {
				if (!create.isPending) create.reset()
			},
		},
		onSubmitInvalid: ({ formApi }) => {
			const [invalid] = Object.keys(formApi.getAllErrors().fields)
			if (invalid) focusField(invalid)
		},
		onSubmit: ({ value }) => {
			const name = parseServiceName(value.name)
			if (!name || create.isPending) return
			create.mutate(
				{
					kind: entry.id,
					name,
					resources: entry.sizes[value.size],
					settings: value.settings,
				},
				{
					onError: (error) => {
						if (error instanceof NameTaken) focusField('name')
					},
				},
			)
		},
	})
	const size = useSelector(form.store, ({ values }) => values.size)

	const created = create.data
	const added = created?.resources ?? entry.sizes[size]
	const quotaBefore =
		quota.data && created
			? withoutService(quota.data, project.id, created.name)
			: quota.data
	const blocked =
		!created &&
		quota.data !== undefined &&
		blockingResource(quota.data, added) !== undefined

	return (
		<Page>
			<div className="flex flex-col gap-7">
				<Link
					to="/projects/$project/create"
					params={{ project: project.id }}
					className="-mt-2 -mb-3 -ml-2 inline-flex min-h-8 items-center gap-1.5 self-start rounded-[7px] px-2 font-medium text-muted hover:text-foreground"
				>
					<ChevronLeft size={14} aria-hidden />
					{texts.configure.back}
				</Link>
				<header className="flex items-center gap-5">
					<RaisedIcon name={entry.id} size="medium" tilt="left" />
					<div className="min-w-0">
						<h1 className="text-page-title">{entry.title}</h1>
						<p className="mt-1.5 text-[14px] text-muted">
							{texts.configure.description(entry.summary)}
						</p>
					</div>
				</header>
				<form
					ref={formElement}
					noValidate
					onSubmit={(event) => {
						event.preventDefault()
						void form.handleSubmit()
					}}
					className="flex flex-wrap items-start gap-10"
				>
					<section
						aria-label={texts.configure.settings}
						className="flex min-w-0 flex-[1_1_420px] flex-col gap-6"
					>
						<form.Field
							name="name"
							validators={{ onDynamic: ({ value }) => nameProblem(value) }}
						>
							{({ state, name, handleChange }) => (
								<TextInput
									name={name}
									label={texts.configure.name}
									value={state.value}
									error={
										create.error instanceof NameTaken
											? texts.errors.nameTaken
											: state.meta.errors[0]
									}
									onChange={handleChange}
								/>
							)}
						</form.Field>
						<form.Field name="size">
							{({ state, name, handleChange }) => (
								<SizePicker
									name={name}
									sizes={entry.sizes}
									selected={state.value}
									onSelect={handleChange}
								/>
							)}
						</form.Field>
						{entry.fields.map((field) => (
							<form.Field
								key={field.id}
								name={`settings.${field.id}`}
								validators={{
									onDynamic: ({ value }) => settingProblem(field, value),
								}}
							>
								{({ state, name, handleChange }) => (
									<SettingControl
										name={name}
										field={field}
										value={state.value}
										error={state.meta.errors[0]}
										now={new Date()}
										onChange={handleChange}
									/>
								)}
							</form.Field>
						))}
					</section>
					<section
						aria-label={quotaTexts.effect.title}
						className="squircle min-w-0 flex-[1_1_320px] rounded-[14px] bg-tile p-5"
					>
						<Loadable
							source={{ ...quota, data: quotaBefore }}
							texts={quotaTexts}
							skeleton={<Skeleton className="h-[184px]" />}
						>
							{(loaded) => (
								<QuotaEffect
									quota={loaded}
									added={added}
									done={created !== undefined}
								/>
							)}
						</Loadable>
						{create.error && !(create.error instanceof NameTaken) && (
							<p role="alert" className="mt-4 text-[14px] text-danger-ink">
								{creationProblem(create.error)}
							</p>
						)}
						{created ? (
							<CreatedMessage project={project.id} service={created.name} />
						) : (
							<button
								type="submit"
								disabled={blocked}
								aria-disabled={blocked || create.isPending}
								className={`${button({ size: 'large' })} mt-[18px] w-full disabled:cursor-not-allowed disabled:bg-track disabled:text-subtle`}
							>
								{submitText(blocked, create.isPending)}
							</button>
						)}
					</section>
				</form>
			</div>
		</Page>
	)
}

function nameProblem(name: string): string | undefined {
	if (name === '') return texts.errors.nameMissing
	return parseServiceName(name) ? undefined : texts.errors.nameInvalid
}

function settingProblem(
	{ type, label }: CatalogField,
	value: string | boolean,
): string | undefined {
	return type === 'text' && String(value).trim() === ''
		? texts.errors.required(label)
		: undefined
}

function creationProblem(error: Error): string {
	if (error instanceof QuotaExceeded) return texts.errors.quotaExceeded
	if (error instanceof Forbidden) return texts.errors.forbidden
	return texts.errors.failed
}

function submitText(blocked: boolean, pending: boolean): string {
	if (blocked) return texts.configure.blocked
	return pending ? texts.configure.creating : texts.configure.create
}
