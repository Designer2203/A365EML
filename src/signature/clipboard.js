/**
 * Clipboard helpers.
 *
 * copyRichHtml  – puts formatted HTML on the clipboard (plus a plain-text
 *                 alternative) so it pastes as a styled signature into
 *                 Outlook, Gmail and other rich-text editors.
 * copyPlainText – puts raw text on the clipboard (used for the HTML source).
 */

function canUseAsyncClipboard() {
  return (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof window !== 'undefined' &&
    window.isSecureContext
  );
}

/** Fallback: select a rendered copy of the HTML and run the copy command. */
function legacyCopyRich(html) {
  const container = document.createElement('div');
  container.setAttribute('contenteditable', 'true');
  container.setAttribute('aria-hidden', 'true');
  container.style.position = 'fixed';
  container.style.left = '-10000px';
  container.style.top = '0';
  container.style.opacity = '0';
  container.style.pointerEvents = 'none';
  container.style.background = '#ffffff';
  container.innerHTML = html;
  document.body.appendChild(container);

  const selection = window.getSelection();
  const previousRanges = [];
  for (let i = 0; i < selection.rangeCount; i += 1) {
    previousRanges.push(selection.getRangeAt(i));
  }

  const range = document.createRange();
  range.selectNodeContents(container);
  selection.removeAllRanges();
  selection.addRange(range);

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }

  selection.removeAllRanges();
  previousRanges.forEach((r) => selection.addRange(r));
  document.body.removeChild(container);
  return ok;
}

/** Fallback: copy text through a temporary textarea. */
function legacyCopyText(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.left = '-10000px';
  textarea.style.top = '0';
  document.body.appendChild(textarea);
  textarea.select();
  textarea.setSelectionRange(0, text.length);

  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(textarea);
  return ok;
}

/**
 * Copy formatted HTML for direct pasting into Outlook / Gmail signature editors.
 * @returns {Promise<boolean>} true when the copy succeeded
 */
export async function copyRichHtml(html, plainText = '') {
  if (canUseAsyncClipboard() && typeof window.ClipboardItem !== 'undefined') {
    try {
      const item = new window.ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([plainText], { type: 'text/plain' })
      });
      await navigator.clipboard.write([item]);
      return true;
    } catch {
      // Fall through to the selection-based approach.
    }
  }
  return legacyCopyRich(html);
}

/**
 * Copy raw text (e.g. HTML source code).
 * @returns {Promise<boolean>} true when the copy succeeded
 */
export async function copyPlainText(text) {
  if (canUseAsyncClipboard() && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the textarea approach.
    }
  }
  return legacyCopyText(text);
}

/** Trigger a browser download of text content. */
export function downloadTextFile(fileName, content, mimeType = 'text/html') {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
