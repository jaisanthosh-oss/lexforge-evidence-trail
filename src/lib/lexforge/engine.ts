import { rules } from './rules';
import type { Analysis, Conflict, Evidence, FactKind, Jurisdiction, MatchedFact, MatchedRule, RegulatoryRule } from './types';
const patterns: Record<FactKind, RegExp> = {
 personal: /\b(personal data|personal records|customer profiles|identifiable data|identifiable telemetry)\b/gi,
 erasure: /\b(deletion|delete|erasure|erase|right to be forgotten)\b/gi,
 broker: /\b(broker-dealer|broker dealer|brokerage)\b/gi,
 record: /\b(transaction records|electronic records|personal records|trade records|regulated records)\b/gi,
 worm: /\b(WORM|write.once.read.many|immutable storage)\b/gi,
 audit: /\b(audit.trail|audit trail)\b/gi,
 transfer: /\b(transfer|cross.border|outside the EU|outside India|overseas)\b/gi,
 restricted: /\b(restricted country|restricted countries|restricted destination)\b/gi,
 ai: /\b(AI|artificial intelligence|high.risk AI)\b/gi,
 telemetry: /\b(telemetry|continuous monitoring)\b/gi,
 euRetention: /\b(Union legal obligation|Member State legal obligation|EU legal retention obligation)\b/gi,
 safeguards: /\b(standard contractual clauses|adequacy decision|SCCs)\b/gi,
 anonymous: /\b(truly anonymous data|irreversibly anonymised data|irreversibly anonymized data)\b/gi,
};
export function extractFacts(specification: string): MatchedFact[] {
 return (Object.entries(patterns) as [FactKind, RegExp][]).flatMap(([kind, pattern]) => {
  const matches: MatchedFact[] = [];
  for (const match of specification.matchAll(new RegExp(pattern.source, 'gi'))) {
   const start = match.index;
   const prefix = specification.slice(Math.max(0, start - 45), start);
   // Explicit local negations do not establish a positive trigger.
   if (/\b(no|not|never|without|do not|does not|don't)\s+(?:\w+\s+){0,3}$/i.test(prefix)) continue;
   matches.push({ kind, text: match[0], start, end: start + match[0].length });
  }
  return matches;
 }).sort((a, b) => a.start - b.start || a.end - b.end);
}
export function citationIntegrity(evidence: Evidence[]): Analysis['integrity'] {
 const unique = [...new Map(evidence.map(item => [item.id, item])).values()];
 const verified = unique.filter(item => item.status === 'VERIFIED').length;
 return { verified, needsReview: unique.length - verified, total: unique.length, percentage: unique.length ? Math.round(verified / unique.length * 100) : 0 };
}
function matchRule(rule: RegulatoryRule, facts: MatchedFact[]): MatchedRule | null {
 if (!rule.triggerGroups.every(group => group.some(kind => facts.some(f => f.kind === kind)))) return null;
 const exceptions = rule.exceptions.map(exception => ({ id: exception.id, description: exception.description, effect: exception.effect, outcome: exception.facts.length === 0 ? 'Requires legal review' as const : exception.facts.every(kind => facts.some(f => f.kind === kind)) ? 'Supported by specification' as const : 'Not established' as const }));
 return { rule, facts: facts.filter(f => rule.triggerGroups.some(group => group.includes(f.kind))), exceptions, excluded: exceptions.some(e => e.effect === 'exclude' && e.outcome === 'Supported by specification') };
}
interface Compatibility { title: string; reasoning: string; conditions: string[]; steps: string[] }
// Reusable action compatibility operators, not scenario/preset-specific outputs.
function compatibility(a: MatchedRule, b: MatchedRule): Compatibility | null {
 const actions = new Set([a.rule.obligation.action, b.rule.obligation.action]);
 if (actions.has('erase') && actions.has('preserve')) {
  if ([...a.exceptions, ...b.exceptions].some(e => e.effect === 'resolve' && e.outcome === 'Supported by specification')) return null;
  return { title: 'Erasure vs. regulated record preservation', reasoning: 'If the same personal records are both subject to a valid erasure request and covered by a preservation duty, irreversible deletion would prevent required reconstruction. Different jurisdictions alone do not establish a direct legal conflict. A foreign retention duty does not automatically satisfy GDPR Article 17(3)(b). An audit trail is an alternative preservation method, not permission to destroy the original.', conditions: ['Confirm both regimes apply to the same records and an Article 17(1) erasure ground exists.', 'Establish whether an Article 17(3) exception applies; validate any Union or Member State retention duty, legal-claims necessity or other exception.', 'Limit retained records to the necessary scope and applicable period.'], steps: ['Partition regulated records and erasable customer profiles.', 'Route erasure requests through a documented exception and retention review.', 'Use WORM or a compliant reconstructable audit trail for covered records.'] };
 }
 if (actions.has('require-telemetry') && (actions.has('minimize') || actions.has('erase'))) {
  return { title: actions.has('erase') ? 'Simulated telemetry retention vs. erasure' : 'Simulated telemetry mandate vs. data minimisation', reasoning: 'The fictional mandate assumes identifiable telemetry must be retained. Erasure or minimisation can pull in a different direction only when the same data and purpose overlap. Necessity, retention duration and exceptions may reconcile the design. This is a simulated tension, not a conflict between enacted legal requirements.', conditions: ['Treat the emergency mandate as a fictional assumption only.', 'Check whether anonymised or reduced telemetry meets the scenario objective.', 'Review necessity, lawful basis, retention duration and erasure exceptions.'], steps: ['Minimise telemetry fields and identifiability.', 'Use bounded retention and purpose-separated storage.', 'Never use the fictional mandate as a legal basis.'] };
 }
 return null;
}
export function analyze(specification: string, jurisdictions: Jurisdiction[], catalog: RegulatoryRule[] = rules): Analysis {
 const facts = extractFacts(specification);
 const matches = catalog.filter(rule => jurisdictions.includes(rule.jurisdiction)).map(rule => matchRule(rule, facts)).filter((match): match is MatchedRule => match !== null);
 const active = matches.filter(match => !match.excluded);
 const conflicts: Conflict[] = [];
 for (let i = 0; i < active.length; i++) {
  const a = active[i]; if (!a) continue;
  for (const b of active.slice(i + 1)) {
   if (!a.rule.conflictsWith.includes(b.rule.id) && !b.rule.conflictsWith.includes(a.rule.id)) continue;
   const result = compatibility(a, b); if (!result) continue;
   const scenario = a.rule.scenario || b.rule.scenario;
   conflicts.push({ id: `${a.rule.id}:${b.rule.id}`, classification: 'Conditional tension', title: result.title, ruleIds: [a.rule.id, b.rule.id], triggers: [...a.facts, ...b.facts], requirementA: a.rule.obligation.description, requirementB: b.rule.obligation.description, exceptions: [...a.exceptions, ...b.exceptions], reasoning: result.reasoning, resolutionConditions: result.conditions, engineeringResponse: result.steps, evidence: [a.rule.evidence, b.rule.evidence], scenario });
  }
 }
 for (const match of active.filter(m => m.rule.obligation.action === 'restrict-transfer')) {
  const supported = match.exceptions.some(e => e.outcome === 'Supported by specification');
  conflicts.push({ id: `${match.rule.id}:architecture`, classification: 'Potential compliance risk', title: match.rule.scenario ? 'Hypothetical restricted-country routing' : supported ? 'Transfer safeguards require validation' : 'Cross-border transfer safeguards not established', ruleIds: [match.rule.id], triggers: match.facts, requirementA: match.rule.obligation.description, requirementB: 'The specification routes personal data across borders; destination, recipients and effective safeguards must be established.', exceptions: match.exceptions, reasoning: match.rule.scenario ? 'The specification describes a restricted-country transfer. Under the hypothetical notification this routing would need review. No actual country restriction or commencement date has been verified.' : supported ? 'The specification mentions a mechanism, but merely naming it does not establish its legal validity or scope. This is a validation risk, not a finding that the transfer is prohibited.' : 'A transfer trigger is present, but the specification does not establish a valid Chapter V mechanism. Missing information is a potential compliance risk, not proof of an unlawful transfer.', resolutionConditions: match.rule.conditions, engineeringResponse: match.rule.engineering, evidence: [match.rule.evidence], scenario: match.rule.scenario });
 }
 const evidence = [...new Map(matches.map(m => [m.rule.evidence.id, m.rule.evidence])).values()];
 return { specification, jurisdictions: [...jurisdictions], facts, matches, conflicts, recommendations: active.map(m => ({ id: `REC-${m.rule.id}`, title: m.rule.title, steps: m.rule.engineering, ruleIds: [m.rule.id] })), evidence, integrity: citationIntegrity(evidence), classification: conflicts.some(c => c.classification === 'Direct legal conflict') ? 'Direct legal conflict' : conflicts.some(c => c.classification === 'Conditional tension') ? 'Conditional tension' : conflicts.length ? 'Potential compliance risk' : 'No conflict detected' };
}
