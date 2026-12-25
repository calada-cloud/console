import { texts } from '../texts'

/** Says why the actions are missing. */
export function ReadOnlyNotice({ team }: { readonly team: string }) {
	return (
		<p className="squircle rounded-[14px] bg-tile p-4 text-[14px] text-soft">
			{texts.readOnly(team)}
		</p>
	)
}
