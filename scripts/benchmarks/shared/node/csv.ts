export type CsvValue = string | number | boolean | null;

export type CsvRow = Record<string, CsvValue>;

const escapeCell = (value: CsvValue): string => {
	if (value === null) {
		return '';
	}
	const text = String(value);
	if (!/[",\n]/.test(text)) {
		return text;
	}
	return `"${text.replace(/"/g, '""')}"`;
};

export const toCsv = (rows: ReadonlyArray<CsvRow>): string => {
	const columns = [
		...new Set(
			rows.flatMap((row) => {
				return Object.keys(row);
			}),
		),
	];
	const lines = rows.map((row) => {
		return columns
			.map((column) => {
				return escapeCell(row[column] ?? null);
			})
			.join(',');
	});
	return `${[columns.join(','), ...lines].join('\n')}\n`;
};

export const parseSimpleCsv = (
	text: string,
): Array<Record<string, string>> => {
	const [header = '', ...rest] = text.trim().split(/\r?\n/);
	const columns = header.split(',');
	return rest.map((line) => {
		const cells = line.split(',');
		if (cells.length !== columns.length) {
			throw new Error(`Malformed CSV line: ${line}`);
		}
		return Object.fromEntries(
			columns.map((column, index) => {
				return [column, cells[index] ?? ''];
			}),
		);
	});
};
