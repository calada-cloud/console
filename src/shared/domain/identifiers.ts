import { normalizeText } from './text'

declare const brand: unique symbol

type Identifier<Name extends string> = string & { readonly [brand]: Name }

export type OrganizationId = Identifier<'organization'>
export type ProjectId = Identifier<'project'>
export type TeamId = Identifier<'team'>
export type ServiceName = Identifier<'service'>

const slugPattern = /^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/

function isIdentifier<Name extends string>(
	value: string,
): value is Identifier<Name> {
	return slugPattern.test(value)
}

function identifier<Name extends string>(
	name: Name,
	value: string,
): Identifier<Name> {
	if (!isIdentifier<Name>(value))
		throw new TypeError(`Invalid ${name} id: ${value}`)
	return value
}

export const organizationId = (value: string): OrganizationId =>
	identifier('organization', value)

export const projectId = (value: string): ProjectId =>
	identifier('project', value)

export const teamId = (value: string): TeamId => identifier('team', value)

export const serviceName = (value: string): ServiceName =>
	identifier('service', value)

export function parseServiceName(value: string): ServiceName | undefined {
	return isIdentifier<'service'>(value) ? value : undefined
}

export function parseTeamId(value: string): TeamId | undefined {
	return isIdentifier<'team'>(value) ? value : undefined
}

/** The identifier a display name gives, or nothing when the name has no usable one. */
export function slugOf(name: string): string | undefined {
	const slug = normalizeText(name)
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
	return slugPattern.test(slug) ? slug : undefined
}

/** Adds a number to a slug already given, even to something deleted since. */
export function unusedSlug(slug: string, given: ReadonlySet<string>): string {
	let candidate = slug
	for (let next = 2; given.has(candidate); next += 1)
		candidate = `${slug}-${next}`
	return candidate
}
