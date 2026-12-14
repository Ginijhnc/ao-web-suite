import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { z } from 'zod';
import { round } from './node/stats.ts';

const MB = 1024 * 1024;

export type ProcessType = 'renderer' | 'gpu';

export type ProcessCpu = Record<ProcessType, number>;

export type ProcessMemory = {
	rendererWorkingSetMb: number;
	rendererPrivateMb: number;
	rendererGpuMemoryMb: number;
	gpuWorkingSetMb: number;
	gpuPrivateMb: number;
	gpuGpuMemoryMb: number;
};

export type ProcessMonitor = {
	refreshProcesses: () => Promise<void>;
	readCpu: () => Promise<ProcessCpu>;
	readMemory: () => Promise<ProcessMemory>;
	stop: () => void;
};

const PROCESS_MONITOR_SCRIPT = String.raw`
$marker = '__MARKER__'
$category = New-Object System.Diagnostics.PerformanceCounterCategory('GPU Process Memory')
$null = $category.ReadCategory()
$processes = @()
function Write-Json($value) {
    $items = @($value | Where-Object { $_ })
    [Console]::Out.WriteLine((ConvertTo-Json -Compress -Depth 3 -InputObject $items))
    [Console]::Out.Flush()
}
function Get-GpuMemory {
    $gpu = @{}
    $data = $category.ReadCategory()
    foreach ($name in 'dedicated usage', 'shared usage') {
        $counter = $data[$name]
        foreach ($instance in $counter.Keys) {
            if ($instance -match '^pid_(\d+)_') {
                $id = [int]$matches[1]
                $gpu[$id] = [int64]$gpu[$id] + [int64]$counter[$instance].RawValue
            }
        }
    }
    return $gpu
}
[Console]::Out.WriteLine('ready')
[Console]::Out.Flush()
while ($null -ne ($line = [Console]::In.ReadLine())) {
    if ($line -eq 'processes') {
        $all = @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'")
        $browserIds = @($all | Where-Object { $_.CommandLine -like "*$marker*" -and $_.CommandLine -notmatch '--type=' } | ForEach-Object { $_.ProcessId })
        $processes = @($all | Where-Object { $browserIds -contains $_.ParentProcessId } | ForEach-Object {
            $type = 'other'
            if ($_.CommandLine -match '--type=(\S+)') { $type = $matches[1] }
            [pscustomobject]@{
                id = [int]$_.ProcessId
                type = $type
            }
        })
        Write-Json $processes
    } elseif ($line -eq 'cpu') {
        $rows = foreach ($process in $processes) {
            $live = Get-Process -Id $process.id -ErrorAction SilentlyContinue
            if ($live) {
                [pscustomobject]@{
                    type = $process.type
                    cpuMs = $live.TotalProcessorTime.TotalMilliseconds
                }
            }
        }
        Write-Json $rows
    } elseif ($line -eq 'memory') {
        $gpu = Get-GpuMemory
        $rows = foreach ($process in $processes) {
            $live = Get-Process -Id $process.id -ErrorAction SilentlyContinue
            if ($live) {
                [pscustomobject]@{
                    type = $process.type
                    workingSet = $live.WorkingSet64
                    privateBytes = $live.PrivateMemorySize64
                    gpuMemory = [int64]$gpu[$process.id]
                }
            }
        }
        Write-Json $rows
    }
}
`;

const processListSchema = z.array(
	z.object({ id: z.number(), type: z.string() }),
);

const cpuListSchema = z.array(
	z.object({ type: z.string(), cpuMs: z.number() }),
);

const memoryListSchema = z.array(
	z.object({
		type: z.string(),
		workingSet: z.number(),
		privateBytes: z.number(),
		gpuMemory: z.number(),
	}),
);

const PROCESS_TYPES: Record<string, ProcessType> = {
	renderer: 'renderer',
	'gpu-process': 'gpu',
};

type PendingLine = {
	resolve: (line: string) => void;
	reject: (error: Error) => void;
};

const sumByType = <T extends { type: string }>(
	rows: ReadonlyArray<T>,
	type: ProcessType,
	read: (row: T) => number,
): number => {
	return rows
		.filter((row) => {
			return PROCESS_TYPES[row.type] === type;
		})
		.reduce((sum, row) => {
			return sum + read(row);
		}, 0);
};

const parseWith = <T>(schema: z.ZodType<T>, line: string): T => {
	const raw: unknown = JSON.parse(line);
	const result = schema.safeParse(raw);
	if (!result.success) {
		throw new Error(
			`Unexpected process monitor answer: ${line} (${result.error.message})`,
		);
	}
	return result.data;
};

export const startProcessMonitor = async (
	profileDir: string,
): Promise<ProcessMonitor> => {
	const script = PROCESS_MONITOR_SCRIPT.replace(
		'__MARKER__',
		profileDir.replace(/'/g, "''"),
	);
	const child = spawn(
		'powershell.exe',
		['-NoProfile', '-NonInteractive', '-Command', script],
		{ stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true },
	);
	const waiting: Array<PendingLine> = [];
	let stderr = '';
	child.stderr.on('data', (chunk: Buffer) => {
		stderr += chunk.toString();
	});
	child.on('exit', (code) => {
		waiting.splice(0).forEach((pending) => {
			pending.reject(
				new Error(
					`Process monitor exited with ${code ?? 'no code'}: ${stderr}`,
				),
			);
		});
	});
	createInterface({ input: child.stdout }).on('line', (line) => {
		waiting.shift()?.resolve(line);
	});

	const nextLine = (): Promise<string> => {
		return new Promise((resolve, reject) => {
			waiting.push({ resolve, reject });
		});
	};

	const request = (command: string): Promise<string> => {
		const answer = nextLine();
		child.stdin.write(`${command}\n`);
		return answer;
	};

	await nextLine();

	return {
		refreshProcesses: async () => {
			const processes = parseWith(
				processListSchema,
				await request('processes'),
			);
			if (processes.length === 0) {
				throw new Error(
					`No Chrome processes found for profile ${profileDir}`,
				);
			}
		},
		readCpu: async (): Promise<ProcessCpu> => {
			const rows = parseWith(cpuListSchema, await request('cpu'));
			return {
				renderer: sumByType(rows, 'renderer', (row) => {
					return row.cpuMs;
				}),
				gpu: sumByType(rows, 'gpu', (row) => {
					return row.cpuMs;
				}),
			};
		},
		readMemory: async (): Promise<ProcessMemory> => {
			const rows = parseWith(
				memoryListSchema,
				await request('memory'),
			);
			const sumMb = (
				type: ProcessType,
				read: (row: (typeof rows)[number]) => number,
			): number => {
				return round(sumByType(rows, type, read) / MB);
			};
			return {
				rendererWorkingSetMb: sumMb('renderer', (row) => {
					return row.workingSet;
				}),
				rendererPrivateMb: sumMb('renderer', (row) => {
					return row.privateBytes;
				}),
				rendererGpuMemoryMb: sumMb('renderer', (row) => {
					return row.gpuMemory;
				}),
				gpuWorkingSetMb: sumMb('gpu', (row) => {
					return row.workingSet;
				}),
				gpuPrivateMb: sumMb('gpu', (row) => {
					return row.privateBytes;
				}),
				gpuGpuMemoryMb: sumMb('gpu', (row) => {
					return row.gpuMemory;
				}),
			};
		},
		stop: () => {
			child.stdin.end();
			child.kill();
		},
	};
};
