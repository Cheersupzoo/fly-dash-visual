export async function copyToClipboard(text: string): Promise<void> {
	if (typeof navigator === 'undefined') {
		throw new Error('Clipboard is not available in this environment.');
	}

	if (navigator.clipboard?.writeText) {
		await navigator.clipboard.writeText(text);
		return;
	}

	// Fallback for older browsers
	const textarea = document.createElement('textarea');
	textarea.value = text;
	textarea.style.position = 'fixed';
	textarea.style.left = '-9999px';
	textarea.style.top = '0';
	document.body.appendChild(textarea);
	textarea.focus();
	textarea.select();

	try {
		const successful = document.execCommand('copy');
		if (!successful) {
			throw new Error('Copy command was unsuccessful.');
		}
	} finally {
		document.body.removeChild(textarea);
	}
}

