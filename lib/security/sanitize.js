/** Normalize untrusted text before persistence. React escapes rendered text by default. */
export function cleanText(value, maxLength = 500) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFKC').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/<\s*script\b[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '').trim().slice(0, maxLength);
}
