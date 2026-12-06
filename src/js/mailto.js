/** メールで要望を送るためのリンク（mailto:）を作る。件名・本文は、日本語でも壊れないよう、きちんと符号化する */
export function buildMailto({ to, subject, body }) {
  const q = [];
  if (subject) q.push(`subject=${encodeURIComponent(subject)}`);
  if (body) q.push(`body=${encodeURIComponent(body)}`);
  return `mailto:${to}${q.length ? `?${q.join('&')}` : ''}`;
}
