declare const brand: unique symbol

type Identifier<Name extends string> = string & { readonly [brand]: Name }

export type ProjectId = Identifier<'project'>
export type TeamId = Identifier<'team'>

const slugPattern = /^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/

function isProjectId(value: string): value is ProjectId {
	return slugPattern.test(value)
}

function isTeamId(value: string): value is TeamId {
	return slugPattern.test(value)
}

export function projectId(value: string): ProjectId {
	if (!isProjectId(value)) throw new TypeError(`Invalid project id: ${value}`)
	return value
}

export function teamId(value: string): TeamId {
	if (!isTeamId(value)) throw new TypeError(`Invalid team id: ${value}`)
	return value
}
