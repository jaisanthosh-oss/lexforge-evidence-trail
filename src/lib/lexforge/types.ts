export type Jurisdiction = 'EU' | 'US' | 'IN';
export type VerificationStatus = 'NEEDS REVIEW' | 'VERIFIED';
export type Classification = 'Direct legal conflict' | 'Conditional tension' | 'Potential compliance risk' | 'No conflict detected';
export type FactKind = 'personal' | 'erasure' | 'broker' | 'record' | 'worm' | 'audit' | 'transfer' | 'restricted' | 'ai' | 'telemetry' | 'euRetention' | 'safeguards' | 'anonymous';
export interface MatchedFact { kind: FactKind; text: string; start: number; end: number }
export interface Evidence { id: string; reference: string; url: string; summary: string; status: VerificationStatus; kind: 'Legal summary' | 'Hypothetical scenario'; verificationNote: string }
export interface ExceptionRule { id: string; description: string; facts: FactKind[]; effect: 'exclude' | 'resolve' | 'qualify' }
export interface ExceptionCheck { id: string; description: string; outcome: 'Supported by specification' | 'Not established' | 'Requires legal review'; effect: ExceptionRule['effect'] }
export interface Obligation { action: 'erase' | 'preserve' | 'minimize' | 'restrict-transfer' | 'require-telemetry'; asset: 'personal records' | 'personal data' | 'telemetry'; description: string }
export interface RegulatoryRule { id: string; jurisdiction: Jurisdiction; statute: string; provision: string; title: string; triggerGroups: FactKind[][]; obligation: Obligation; exceptions: ExceptionRule[]; conflictsWith: string[]; evidence: Evidence; engineering: string[]; scenario: boolean; conditions: string[] }
export interface MatchedRule { rule: RegulatoryRule; facts: MatchedFact[]; exceptions: ExceptionCheck[]; excluded: boolean }
export interface Recommendation { id: string; title: string; steps: string[]; ruleIds: string[] }
export interface Conflict { id: string; classification: Exclude<Classification, 'No conflict detected'>; title: string; ruleIds: string[]; triggers: MatchedFact[]; requirementA: string; requirementB: string; exceptions: ExceptionCheck[]; reasoning: string; resolutionConditions: string[]; engineeringResponse: string[]; evidence: Evidence[]; scenario: boolean }
export interface Analysis { specification: string; jurisdictions: Jurisdiction[]; facts: MatchedFact[]; matches: MatchedRule[]; conflicts: Conflict[]; recommendations: Recommendation[]; evidence: Evidence[]; integrity: { verified: number; needsReview: number; total: number; percentage: number }; classification: Classification }
