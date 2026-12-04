import type { Jurisdiction } from './types';
export interface Preset { id: string; name: string; category: string; specification: string; jurisdictions: Jurisdiction[] }
export const presets: Preset[] = [
 { id: 'broker', name: 'Cross-border brokerage', category: 'FINANCIAL SERVICES', specification: 'We operate a broker-dealer platform for EU and US customers. We store personal data in transaction records and customer profiles. Users can request deletion of all personal records. Electronic records use WORM storage. We transfer personal data to servers outside the EU and India for processing.', jurisdictions: ['EU', 'US', 'IN'] },
 { id: 'ai', name: 'Emergency AI telemetry', category: 'FICTIONAL SCENARIO', specification: 'Our high-risk AI service collects continuous telemetry containing personal data about EU users. Users can request erasure of their personal data. We retain telemetry indefinitely for emergency oversight.', jurisdictions: ['EU'] },
 { id: 'india', name: 'Restricted-country transfer', category: 'HYPOTHETICAL SCENARIO', specification: 'Our service processes personal data in India. We transfer personal data to a restricted country for processing and analytics.', jurisdictions: ['IN'] },
];
