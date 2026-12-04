import { describe, expect, it } from 'vitest';
import { analyze, citationIntegrity, extractFacts } from './engine';
import { rules } from './rules';
import { presets } from './presets';
const spec = 'Our broker-dealer keeps personal data in transaction records. Customers request deletion of personal records. We use WORM.';
describe('Deterministic regulatory engine', () => {
 it('computes a conditional erasure / preservation tension from input', () => {
  const result = analyze(spec, ['EU', 'US']);
  expect(result.conflicts.map(c => c.classification)).toEqual(['Conditional tension']);
  expect(result.conflicts[0]?.ruleIds).toEqual(['EU-GDPR-17', 'US-SEC-17A4']);
  expect(result.conflicts[0]?.triggers.some(f => f.text === 'deletion')).toBe(true);
 });
 it('changes conflicts when a jurisdiction is removed', () => {
  expect(analyze(spec, ['EU']).conflicts).toHaveLength(0);
  expect(analyze(spec, ['EU', 'US']).conflicts).toHaveLength(1);
 });
 it('changes rules when the editable product specification changes', () => {
  expect(analyze('A calculator performs local arithmetic.', ['EU', 'US', 'IN']).matches).toHaveLength(0);
  expect(analyze(spec, ['EU', 'US']).matches.length).toBeGreaterThan(0);
 });
 it('evaluates the Article 17(3)(b) exception before reporting a conflict', () => {
  const result = analyze(spec + ' Necessary retention is required by a Union legal obligation.', ['EU', 'US']);
  expect(result.conflicts).toHaveLength(0);
  expect(result.matches.find(m => m.rule.id === 'EU-GDPR-17')?.exceptions.find(e => e.id === '17-3-b')?.outcome).toBe('Supported by specification');
 });
 it('does not treat a US retention obligation as an EU exception', () => {
  expect(analyze(spec + ' Retention is required by US law.', ['EU', 'US']).conflicts).toHaveLength(1);
 });
 it('supports audit-trail preservation without treating it as destructive erasure', () => {
  const result = analyze(spec.replace('WORM', 'a compliant audit trail'), ['EU', 'US']);
  expect(result.matches.some(m => m.rule.id === 'US-SEC-17A4')).toBe(true);
  expect(result.conflicts).toHaveLength(1);
  expect(rules.find(r => r.id === 'US-SEC-17A4')?.obligation.description).toContain('WORM or a compliant audit-trail alternative');
 });
 it('never establishes positive trigger facts from explicit local negation', () => {
  expect(extractFacts('We do not transfer personal data. We never collect telemetry.').some(f => f.kind === 'transfer' || f.kind === 'telemetry')).toBe(false);
 });
 it('calculates real citation counts and percentages including partial verification', () => {
  const first = rules[0]?.evidence; const second = rules[1]?.evidence;
  if (!first || !second) throw new Error('Evidence fixtures missing');
  expect(citationIntegrity([first, second])).toEqual({ verified: 0, needsReview: 2, total: 2, percentage: 0 });
  expect(citationIntegrity([{ ...first, status: 'VERIFIED' }, second])).toEqual({ verified: 1, needsReview: 1, total: 2, percentage: 50 });
  expect(citationIntegrity([]).percentage).toBe(0);
 });
 it('does not present an unverified or simulated rule as a direct legal conflict', () => {
  for (const preset of presets) expect(analyze(preset.specification, preset.jurisdictions).conflicts.some(c => c.classification === 'Direct legal conflict')).toBe(false);
  expect(rules.find(r => r.id === 'EU-AI-14-SIM')?.scenario).toBe(true);
  expect(rules.find(r => r.id === 'EU-AI-14-SIM')?.title).toBe('FICTIONAL SCENARIO — EU AI Act Art. 14 Emergency Telemetry Mandate');
 });
 it('keeps India commencement and restriction assumptions explicitly unverified', () => {
  const rule = rules.find(r => r.id === 'IN-DPDP-16-SIM');
  expect(rule?.title).toBe('India DPDP § 16 - New Restricted-Country Notification');
  expect(rule?.conditions).toContain('Not yet in force (13 May 2027)');
  expect(rule?.evidence.status).toBe('NEEDS REVIEW');
  expect(rule?.scenario).toBe(true);
 });
 it('records source references, exceptions and exact input spans for every result', () => {
  const result = analyze(spec, ['EU', 'US']);
  for (const conflict of result.conflicts) {
   expect(conflict.evidence.length).toBeGreaterThan(0);
   expect(conflict.exceptions.length).toBeGreaterThan(0);
   for (const f of conflict.triggers) expect(spec.slice(f.start, f.end)).toBe(f.text);
  }
 });
 it('treats a named transfer safeguard as unvalidated, not an automatic prohibition', () => {
  const result = analyze('We transfer personal data outside the EU with standard contractual clauses.', ['EU']);
  expect(result.conflicts[0]?.classification).toBe('Potential compliance risk');
  expect(result.conflicts[0]?.exceptions[0]?.outcome).toBe('Supported by specification');
 });
});
