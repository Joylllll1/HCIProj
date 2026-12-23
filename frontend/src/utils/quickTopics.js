export function normalizeQuickTopic(value) {
  return String(value ?? '').normalize('NFKC').replace(/^\s*#+/, '').trim();
}

export const getTopicKey = (topic) => normalizeQuickTopic(topic).toLocaleLowerCase();

export function addQuickTopic(topics, value) {
  const topic = normalizeQuickTopic(value);
  if (!topic) return topics;

  const result = [];
  const seen = new Set();
  for (const current of Array.isArray(topics) ? topics : []) {
    const cleaned = normalizeQuickTopic(current);
    const key = getTopicKey(cleaned);
    if (cleaned && !seen.has(key)) {
      result.push(cleaned);
      seen.add(key);
    }
  }

  const key = getTopicKey(topic);
  if (!seen.has(key)) result.push(topic);
  return result;
}
