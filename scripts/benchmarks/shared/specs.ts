import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import type { CDPSession, Page } from '@playwright/test';

const HOST_SPECS_SCRIPT = String.raw`
$c = Get-CimInstance Win32_Processor | Select-Object -First 1
$s = Get-CimInstance Win32_ComputerSystem
$o = Get-CimInstance Win32_OperatingSystem
"cpu: $($c.Name.Trim()), $($c.NumberOfCores) cores / $($c.NumberOfLogicalProcessors) threads"
"ram: $([math]::Round($s.TotalPhysicalMemory / 1GB, 1)) GB"
Get-CimInstance Win32_PhysicalMemory | ForEach-Object { "  dimm: $($_.Capacity / 1GB) GB @ $($_.Speed) MT/s" }
Get-CimInstance Win32_VideoController | ForEach-Object { "gpu: $($_.Name), driver $($_.DriverVersion)" }
"os: $($o.Caption) $($o.Version)"
Add-Type -AssemblyName System.Windows.Forms
$b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
"screen: $($b.Width)x$($b.Height)"
"power plan: $((powercfg /getactivescheme) -replace '.*\((.*)\).*', '$1')"
`;

export const collectHostSpecs = async (): Promise<string> => {
	const { stdout } = await promisify(execFile)(
		'powershell.exe',
		['-NoProfile', '-NonInteractive', '-Command', HOST_SPECS_SCRIPT],
		{ encoding: 'utf8', windowsHide: true },
	);
	return stdout.replace(/\r/g, '').trim();
};

export const collectBrowserSpecs = async (
	page: Page,
	cdp: CDPSession,
): Promise<ReadonlyArray<string>> => {
	const version = await cdp.send('Browser.getVersion');
	const pageInfo = await page.evaluate(() => {
		const gl = document.createElement('canvas').getContext('webgl');
		const extension = gl?.getExtension('WEBGL_debug_renderer_info');
		const renderer: unknown =
			gl && extension
				? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
				: null;
		return {
			glRenderer:
				typeof renderer === 'string' ? renderer : 'unknown',
			viewport: `${window.innerWidth}x${window.innerHeight}`,
			devicePixelRatio: window.devicePixelRatio,
			cores: navigator.hardwareConcurrency,
		};
	});
	return [
		`chrome: ${version.product}`,
		`v8: ${version.jsVersion}`,
		`gl renderer: ${pageInfo.glRenderer}`,
		`viewport: ${pageInfo.viewport}, device pixel ratio ${pageInfo.devicePixelRatio}`,
		`logical cores seen by the page: ${pageInfo.cores}`,
	];
};

export type GitState = {
	dirty: boolean;
};

const runGit = (args: ReadonlyArray<string>): string => {
	return execFileSync('git', args, { encoding: 'utf8' }).trim();
};

export const readGitState = (): GitState => {
	return {
		dirty: runGit(['status', '--porcelain']) !== '',
	};
};
