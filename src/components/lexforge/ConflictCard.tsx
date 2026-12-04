import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, ExternalLink, GitBranch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Conflict } from '@/lib/lexforge/types';
export function ConflictCard({ conflict, index }: { conflict: Conflict; index: number }) {
 const [open, setOpen] = useState(false);
 const triggers = [...new Set(conflict.triggers.map(f => f.text))];
 return <article className="conflict-card">
  <div className="conflict-header">
   <div className="conflict-kicker"><span className="tag tag-warning"><AlertTriangle size={11}/>{conflict.classification}</span><span className="rule-ids">FINDING {String(index + 1).padStart(2,'0')}</span></div>
   <h3 className="conflict-title">{conflict.title}</h3>
   {conflict.scenario && <div className="mt-2"><span className="tag">FICTIONAL / HYPOTHETICAL SCENARIO</span></div>}
  </div>
  <div className="conflict-body">
   <div className="trigger-label">TRIGGERED BY YOUR SPECIFICATION</div>
   <div className="trigger-chips">{triggers.map(t => <mark key={t}>“{t}”</mark>)}</div>
   <div className="obligations">
    <div><div className="obligation-label">REQUIREMENT A</div><p className="legal-copy">{conflict.requirementA}</p></div>
    <div><div className="obligation-label">REQUIREMENT B</div><p className="legal-copy">{conflict.requirementB}</p></div>
   </div>
  </div>
  <div className="conflict-footer"><span className="rule-ids">{conflict.ruleIds.join(' ↔ ')}</span><Button variant="ghost" className="details-toggle" aria-expanded={open} onClick={() => setOpen(!open)}><GitBranch size={12}/>{open ? 'Hide reasoning' : 'Trace reasoning'}{open ? <ChevronUp/> : <ChevronDown/>}</Button></div>
  {open && <div className="explanation">
   <div className="detail-section"><div className="detail-title">Technical incompatibility reasoning</div><p className="legal-copy">{conflict.reasoning}</p></div>
   <div className="detail-section"><div className="detail-title">Exceptions & exclusions checked</div>{conflict.exceptions.length ? conflict.exceptions.map(e => <div className="exception-item" key={e.id}><p className="legal-copy">{e.description}</p><div className="exception-outcome">{e.id} · {e.outcome}</div></div>) : <p className="legal-copy">No exception is encoded for this rule. Applicable scope and exclusions still require legal review; this is not an exhaustive legal determination.</p>}</div>
   <div className="detail-section"><div className="detail-title">Resolution conditions</div><ul className="step-list">{conflict.resolutionConditions.map(c => <li key={c}>{c}</li>)}</ul></div>
   <div className="detail-section"><div className="detail-title">Engineering response</div><ul className="step-list">{conflict.engineeringResponse.map(c => <li key={c}>{c}</li>)}</ul></div>
   <div className="detail-section"><div className="detail-title">Supporting statute references</div>{conflict.evidence.map(e => <div key={e.id}><a className="source-link" href={e.url} target="_blank" rel="noreferrer">{e.reference}<ExternalLink size={11}/></a><span className="tag tag-warning">{e.status}</span></div>)}</div>
  </div>}
 </article>;
}
