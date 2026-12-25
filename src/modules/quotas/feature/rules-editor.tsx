import { Cpu } from 'lucide-react'
import type { ReactNode } from 'react'
import type { TeamId } from '#/shared/domain/identifiers'
import { PixelIcon } from '#/shared/ui/pixel-icon'
import { SegmentedControl } from '#/shared/ui/segmented-control'
import type { Rule, ServiceRule } from '../domain/rules'
import { useSetRule } from '../hooks/use-quota-changes'
import { texts } from '../texts'

interface RulesEditorProps {
	readonly team: TeamId
	readonly rules: readonly Rule[]
	readonly readOnly: boolean
}

const modes = ['free', 'limited'] as const

export function RulesEditor({ team, rules, readOnly }: RulesEditorProps) {
	return (
		<ul className="border-border border-t">
			{rules.map((rule) =>
				rule.mode === 'on-request' ? (
					<RuleRow
						key={rule.subject}
						icon={
							<span className="flex size-[34px] flex-none items-center justify-center rounded-[8px] border border-input border-dashed text-subtle">
								<Cpu size={18} aria-hidden />
							</span>
						}
						title={texts.rules.subjects[rule.subject]}
						detail={texts.rules.onRequest}
					>
						<span className="rounded-[8px] bg-secondary px-3 py-1.5 text-subtle">
							{texts.rules.later}
						</span>
					</RuleRow>
				) : (
					<ServiceRuleRow
						key={rule.subject}
						team={team}
						rule={rule}
						readOnly={readOnly}
					/>
				),
			)}
		</ul>
	)
}

interface ServiceRuleRowProps {
	readonly team: TeamId
	readonly rule: ServiceRule
	readonly readOnly: boolean
}

function ServiceRuleRow({ team, rule, readOnly }: ServiceRuleRowProps) {
	const { subject, maximum } = rule
	const setRule = useSetRule(team, subject)
	const mode = setRule.isPending ? setRule.variables : rule.mode
	const title = texts.rules.subjects[subject]

	return (
		<RuleRow
			icon={
				<span className="squircle flex size-[34px] flex-none items-center justify-center rounded-[8px] bg-tile">
					<PixelIcon name={subject} size={24} />
				</span>
			}
			title={title}
			detail={
				mode === 'limited'
					? texts.rules.maximum(subject, maximum)
					: texts.rules.free
			}
			error={setRule.isError ? texts.rules.unchanged : undefined}
		>
			{readOnly ? (
				<span className="text-muted">{texts.rules.modes[mode]}</span>
			) : (
				<SegmentedControl
					name={`rule-${subject}`}
					label={texts.rules.label(title)}
					hideLabel
					value={mode}
					options={modes.map((value) => ({
						value,
						label: texts.rules.modes[value],
					}))}
					onChange={(wanted) => setRule.mutate(wanted)}
				/>
			)}
		</RuleRow>
	)
}

interface RuleRowProps {
	readonly icon: ReactNode
	readonly title: string
	readonly detail: string
	readonly error?: string | undefined
	readonly children: ReactNode
}

function RuleRow({ icon, title, detail, error, children }: RuleRowProps) {
	return (
		<li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-border border-b py-[9px]">
			<div className="flex min-w-0 flex-[1_1_220px] items-center gap-3.5">
				{icon}
				<div className="min-w-0">
					<div className="font-medium text-[14px]">{title}</div>
					<div className="text-muted">{detail}</div>
					{error && (
						<p role="alert" className="text-danger-ink">
							{error}
						</p>
					)}
				</div>
			</div>
			{children}
		</li>
	)
}
