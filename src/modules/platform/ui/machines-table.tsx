import { UsedOfLimit } from '#/modules/quotas/ui/used-of-limit'
import { formatShare } from '#/shared/domain/resources'
import { Card } from '#/shared/ui/card'
import { Gauge } from '#/shared/ui/gauge'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import type { Machine } from '../domain/platform'
import { texts } from '../texts'
import { cell, headerCell, row } from './table-styles'

export function MachinesTable({
	machines,
}: {
	readonly machines: Loading<readonly Machine[]>
}) {
	return (
		<Card
			title={texts.machines.title}
			aside={
				machines.data &&
				texts.machines.onlineCount(
					machines.data.filter(({ online }) => online).length,
					machines.data.length,
				)
			}
		>
			<Loadable
				source={machines}
				texts={texts}
				skeleton={<Skeleton className="mx-3.5 mb-3.5 h-[196px]" />}
			>
				{(loaded) =>
					loaded.length === 0 ? (
						<p className={`${row} px-3.5 py-2.5 text-muted`}>
							{texts.machines.empty}
						</p>
					) : (
						<table className="w-full table-fixed tabular-nums">
							<thead>
								<tr className={row}>
									<th
										scope="col"
										className={`${headerCell} w-[19.5%] sm:w-auto`}
									>
										{texts.machines.machine}
									</th>
									<th scope="col" className={`${headerCell} w-[21%] sm:w-auto`}>
										{texts.machines.state}
									</th>
									<th
										scope="col"
										className={`${headerCell} w-[18.5%] sm:w-auto`}
									>
										{texts.units.memory}
									</th>
									<th scope="col" className={`${headerCell} w-[23%] sm:w-auto`}>
										{texts.units.cpu}
									</th>
									<th scope="col" className={`${headerCell} w-[18%] sm:w-auto`}>
										{texts.machines.disk}
									</th>
								</tr>
							</thead>
							<tbody>
								{loaded.map((machine) => (
									<MachineRow key={machine.name} machine={machine} />
								))}
							</tbody>
						</table>
					)
				}
			</Loadable>
		</Card>
	)
}

function MachineRow({
	machine: { name, online, used, capacity },
}: {
	readonly machine: Machine
}) {
	const diskShare = used.storage / capacity.storage
	return (
		<tr className={row}>
			<th scope="row" className={`${cell} whitespace-nowrap font-medium`}>
				{name}
			</th>
			<td className={cell}>
				<span
					className={`flex items-center gap-1.5 whitespace-nowrap ${online ? 'text-success' : 'text-danger-ink'}`}
				>
					<span
						aria-hidden
						className={`size-1.5 flex-none rounded-full ${online ? 'bg-success' : 'bg-danger'}`}
					/>
					{online ? texts.machines.online : texts.machines.offline}
				</span>
			</td>
			<td className={cell}>
				<UsedOfLimit kind="memory" used={used.memory} limit={capacity.memory} />
			</td>
			<td className={cell}>
				<UsedOfLimit kind="cpu" used={used.cpu} limit={capacity.cpu} />
			</td>
			<td className={cell}>
				<div className="mb-1">{formatShare(diskShare)}</div>
				<Gauge share={diskShare} />
			</td>
		</tr>
	)
}
