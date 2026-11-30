// "AI-assisted" task helper (technical prototype).
// It is a transparent rule-based scorer, not a machine-learning model: it reads the
// task text and due date and suggests a priority with the reasons behind it.
// Limitations are documented in the README and in the technical report.

const RULES = [
  { words: ['urgent', 'asap', 'critical', 'blocker', 'outage', 'down', 'security', 'vulnerability'], score: 3, reason: 'mentions an urgent or critical problem' },
  { words: ['bug', 'error', 'fix', 'fail', 'broken', 'crash'], score: 2, reason: 'describes a defect to fix' },
  { words: ['deploy', 'release', 'deadline', 'client', 'exam', 'delivery'], score: 1, reason: 'is related to a delivery or release' },
  { words: ['refactor', 'cleanup', 'idea', 'later', 'optional', 'nice to have', 'research'], score: -1, reason: 'looks like improvement or optional work' },
];

export function suggestPriority({ title = '', description = '', due_date = null }, today = new Date()) {
  const text = `${title} ${description}`.toLowerCase();
  let score = 0;
  const reasons = [];

  for (const rule of RULES) {
    const hit = rule.words.find((w) => text.includes(w));
    if (hit) {
      score += rule.score;
      reasons.push(`The text ${rule.reason} ("${hit}").`);
    }
  }

  if (due_date) {
    const days = Math.ceil((Date.parse(due_date) - today.getTime()) / 86_400_000);
    if (Number.isFinite(days)) {
      if (days < 0) {
        score += 3;
        reasons.push('The due date has already passed.');
      } else if (days <= 3) {
        score += 2;
        reasons.push(`The due date is in ${days} day(s).`);
      } else if (days <= 7) {
        score += 1;
        reasons.push('The due date is within one week.');
      }
    }
  }

  const priority = score >= 3 ? 'high' : score >= 1 ? 'medium' : 'low';
  if (!reasons.length) reasons.push('No urgency signals were found in the text or the date.');
  return { priority, score, reasons, engine: 'rule-based v1' };
}
