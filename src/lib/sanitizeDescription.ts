const AI_CONVERSATION_PATTERN =
  /(?:^|\n)\s*---+\s*\n[\s\S]*?(?:didn['’]t claim|stronger comparison line|tell me what|work it in|as an ai|here is a |let me know if you want)[\s\S]*$/i;

const TRAILING_AI_SENTENCE_PATTERN =
  /(?:^|\n)\s*(?:I didn['’]t claim[^\n]*|If you want a stronger comparison[^\n]*|Let me know if you(?:'d| would) like[^\n]*)\s*$/gi;

export function sanitizeEditorialDescription(raw: string): string {
  let text = String(raw || '').replace(/\r\n/g, '\n').trim();
  if (!text) return '';

  text = text.replace(AI_CONVERSATION_PATTERN, '').trim();
  text = text.replace(TRAILING_AI_SENTENCE_PATTERN, '').trim();
  text = text.replace(/\n\s*---+\s*$/, '').trim();
  text = text.replace(/\bBy Short study\./g, 'By Short Study.');
  text = text.replace(/,\s*$/, '.');
  text = text.replace(/\n{3,}/g, '\n\n').trim();

  return text;
}

export function cleanPlainSummary(raw: string): string {
  const sanitized = sanitizeEditorialDescription(raw);
  return sanitized
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*]\s+/gm, '• ')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function cleanFeatureText(raw: string): string {
  return String(raw || '').replace(/^\s*[-•*]+\s+/, '').trim();
}

export function cleanSpecificationsText(raw: string): string {
  return String(raw || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\t+/g, ': ').trim())
    .filter(Boolean)
    .join(' · ');
}
