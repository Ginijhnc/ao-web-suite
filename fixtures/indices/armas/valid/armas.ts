import type { DirectionalEntryInput } from '@Types/indices';

export const armasWithZeros: Array<DirectionalEntryInput | number> = [
	0,
	{ down: 4719, left: 4718, right: 4720, id: 1, up: 4721 },
	0,
	{ down: 4723, left: 4722, right: 4724, id: 3, up: 4725 },
	{ down: 10269, left: 10268, right: 10270, id: 4, up: 10271 },
	{ down: 23621, left: 23623, right: 23624, id: 75, up: 23622 },
	0,
	0,
	0,
];

export const armasStripped: Array<DirectionalEntryInput> = [
	{ down: 4719, left: 4718, right: 4720, id: 1, up: 4721 },
	{ down: 4723, left: 4722, right: 4724, id: 3, up: 4725 },
	{ down: 10269, left: 10268, right: 10270, id: 4, up: 10271 },
	{ down: 23621, left: 23623, right: 23624, id: 75, up: 23622 },
];

export const armasReplacementStripped: Array<DirectionalEntryInput> = [
	{ id: 2, up: 100, down: 101, left: 102, right: 103 },
	{ id: 5, up: 200, down: 201, left: 202, right: 203 },
];
