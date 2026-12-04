import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowRight, ArrowUpRight, BookOpen, Check, CheckCheck, ChevronRight, CircleHelp, Download, ExternalLink, FileText, Fingerprint, GitBranch, Globe2, Layers3, ListChecks, LoaderCircle, Play, Scale, ShieldCheck, SlidersHorizontal, Sparkles, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConflictCard } from '@/components/lexforge/ConflictCard';
import { HighlightedSpec } from '@/components/lexforge/HighlightedSpec';
import { useAnalysis } from '@/lib/lexforge/use-analysis';
import { presets } from '@/lib/lexforge/presets';
import type { Jurisdiction } from '@/lib/lexforge/types';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'LexForge — Regulatory Conflict Workbench' },
    { name: 'description', content: 'Analyse product specifications against typed regulatory rules, inspect statutory exceptions and trace every finding to its evidence.' },
    { property: 'og:title', content: 'LexForge — Regulatory Conflict Workbench' },
    { property: 'og:description', content: 'An evidence-led workspace for explainable regulatory conflict analysis.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Index,
});
type View = 'analysis' | 'evidence' | 'rules' | 'responses';
const jurisdictions: { id: Jurisdiction; name: string; short: string }[] = [
  { id: 'EU', name: 'European Union', short: 'EU' }, { id: 'US', name: 'United States', short: 'US' }, { id: 'IN', name: 'India', short: 'India' },
];
const defaultSpec = presets[0]?.specification ?? '';
const defaultJurisdictions: Jurisdiction[] = presets[0]?.jurisdictions ?? ['EU', 'US'];

function Index() {
 const [spec, setSpec] = useState(defaultSpec);
 const [selected, setSelected] = useState<Jurisdiction[]>([...defaultJurisdictions]);
 const [presetId, setPresetId] = useState('broker');
 const { analysis, revision, running, error, isStale, runAnalysis } = useAnalysis(defaultSpec, defaultJurisdictions);
 const [view, setView] = useState<View>('analysis');
 const [showInput, setShowInput] = useState(false);
 const dirty = isStale(spec, selected);
 const changePreset = (id: string) => {
  const preset = presets.find(p => p.id === id); if (!preset) return;
  setPresetId(id); setSpec(preset.specification); setSelected([...preset.jurisdictions]);
 };
 const run = async () => { if (await runAnalysis(spec, selected)) setView('analysis'); };
 const exportReport = () => {
  const blob = new Blob([JSON.stringify({ application: 'LexForge', disclaimer: 'Rule-based decision support, not legal advice. Unverified summaries and hypothetical scenarios require legal review.', ...analysis }, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'lexforge-analysis.json'; a.click(); URL.revokeObjectURL(url);
 };
 const views: { id: View; label: string; icon: typeof GitBranch; count: number }[] = [
  { id: 'analysis', label: 'Findings', icon: GitBranch, count: analysis.conflicts.length },
  { id: 'evidence', label: 'Evidence', icon: BookOpen, count: analysis.evidence.length },
  { id: 'rules', label: 'Rules', icon: Layers3, count: analysis.matches.length },
  { id: 'responses', label: 'Responses', icon: ListChecks, count: analysis.recommendations.length },
 ];
 return <div className="app-shell">
  <aside className="sidebar">
   <div><div className="brand"><Scale className="brand-icon" strokeWidth={1.5}/><span>LexForge<span className="text-shell-muted">.</span></span></div><div className="brand-sub">REGULATORY INTELLIGENCE</div></div>
   <nav aria-label="Workspace navigation"><div className="nav-label">WORKSPACE</div>{views.map(item => <Button key={item.id} variant="ghost" className="nav-button" data-active={view === item.id} aria-label={item.label} title={item.label} onClick={() => setView(item.id)}><item.icon/><span className="nav-text">{item.id === 'analysis' ? 'Conflict workbench' : item.id === 'evidence' ? 'Evidence library' : item.id === 'rules' ? 'Regulatory rules' : 'Engineering responses'}</span></Button>)}</nav>
   <div className="sidebar-bottom"><div className="flex items-center gap-2 text-xs"><ShieldCheck size={16}/><span>Evidence before certainty.</span></div><p className="sidebar-note">Legal decision support.<br/>Human review required.</p><div className="flex items-center gap-2 text-xs text-shell-muted"><span className="status-dot"/>Deterministic engine <span className="ml-auto font-mono text-[9px]">v1.0</span></div></div>
  </aside>
  <div className="workspace">
   <header className="topbar"><div className="breadcrumb"><Layers3 size={14}/><span>Workspace</span><ChevronRight size={12}/><span className="workspace-name">Regulatory analysis</span></div><div className="flex items-center gap-4"><span className="tag topbar-right-label"><span className="status-dot"/>LOCAL SESSION</span><a href="https://eur-lex.europa.eu" target="_blank" rel="noreferrer" title="Official EU legal sources" aria-label="Official EU legal sources" className="text-muted-foreground"><CircleHelp size={17}/></a><div className="avatar" title="Product workspace">LF</div></div></header>
   <main className="page">
    <div className="page-title-row"><div><div className="eyebrow">PRODUCT × POLICY × ENGINEERING</div><h1>Regulatory conflict workbench</h1><p className="subtitle">From product requirements to evidence-led engineering decisions.</p></div><Button variant="outline" onClick={exportReport} size="sm"><Download/>Export report<ArrowUpRight/></Button></div>
    <section className="stats" aria-label="Analysis metrics">
     <div className="stat"><div className="stat-label">Rules matched<Layers3 size={14}/></div><div className="stat-value">{String(analysis.matches.length).padStart(2,'0')}</div><div className="stat-detail">Across {analysis.jurisdictions.length} selected jurisdictions</div></div>
     <div className="stat"><div className="stat-label">Potential findings<GitBranch size={14}/></div><div className="stat-value text-warning">{String(analysis.conflicts.length).padStart(2,'0')}</div><div className="stat-detail">{analysis.conflicts.filter(c => c.classification === 'Conditional tension').length} tensions · {analysis.conflicts.filter(c => c.classification === 'Potential compliance risk').length} risks</div></div>
     <div className="stat"><div className="stat-label">Citation integrity<Fingerprint size={14}/></div><div className="stat-value">{analysis.integrity.percentage}<span className="text-lg text-muted-foreground">%</span></div><div className="stat-detail">{analysis.integrity.verified} verified · {analysis.integrity.needsReview} needs review · {analysis.integrity.total} total</div></div>
     <div className="stat"><div className="stat-label">Engineering responses<ListChecks size={14}/></div><div className="stat-value text-primary">{String(analysis.recommendations.length).padStart(2,'0')}</div><div className="stat-detail">Traceable to matched regulatory rules</div></div>
    </section>
    <div className="workbench">
     <section className="input-panel" aria-label="Product specification editor"><div className="panel-heading"><span className="flex items-center gap-2"><SlidersHorizontal size={15}/>Analysis inputs</span><span className="tag">EDITABLE</span></div><div className="panel-body">
      <label className="field-label" htmlFor="preset">Starting scenario<span className="font-normal text-muted-foreground">01</span></label><select className="preset-select" id="preset" value={presetId} onChange={e => changePreset(e.target.value)}>{presets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <div className="field-block"><label className="field-label" htmlFor="spec">Product feature specification<span className="font-normal text-muted-foreground">02</span></label><textarea className="spec-editor" id="spec" value={spec} onChange={e => setSpec(e.target.value)} spellCheck={false}/><div className="field-footer"><span>{spec.length} CHARACTERS</span><span>{dirty ? 'UNANALYSED CHANGES' : 'INPUTS IN SYNC'}</span></div></div>
      <fieldset className="field-block"><legend className="field-label w-full">Applicable jurisdictions<span className="font-normal text-muted-foreground">03</span></legend><div className="jurisdictions">{jurisdictions.map(j => <Button variant="outline" className="jurisdiction-button" key={j.id} title={j.name} aria-label={j.name} aria-pressed={selected.includes(j.id)} onClick={() => setSelected(s => s.includes(j.id) ? s.filter(id => id !== j.id) : [...s,j.id])}>{selected.includes(j.id) ? <Check size={12}/> : <Globe2 size={12}/>} {j.short}</Button>)}</div></fieldset>
      <Button className="run-button" onClick={run} disabled={running || !spec.trim() || !selected.length} aria-busy={running} aria-label={running ? 'Analysing specification…' : 'Run conflict analysis'}>{running ? <LoaderCircle className="motion-safe:animate-spin" size={12}/> : <Play fill="currentColor" size={12}/>}<span role="status">{running ? 'Analysing specification…' : 'Run conflict analysis'}</span><ArrowRight className="ml-auto"/></Button>
      {error && <div role="alert" className="warning-banner mt-3"><TriangleAlert size={14}/><span>{error}</span></div>}
      <p className="input-footnote">{!selected.length ? 'Select at least one jurisdiction.' : !spec.trim() ? 'Enter a product specification.' : 'Legal summaries require source review. Fictional scenarios are not enacted requirements.'}</p>
     </div><div className="pipeline"><div className="trigger-label">ANALYSIS LINEAGE</div><div className="pipeline-nodes"><span className="pipeline-node"><FileText size={14}/></span><ArrowRight size={12}/><span className="pipeline-node"><Fingerprint size={14}/></span><ArrowRight size={12}/><span className="pipeline-node"><Scale size={14}/></span><ArrowRight size={12}/><span className="pipeline-node"><GitBranch size={14}/></span></div><div className="pipeline-labels"><span>INPUT</span><span>FACTS</span><span>RULES</span><span>FINDINGS</span></div></div></section>
     <section className="min-w-0" aria-label="Analysis results" aria-busy={running}>
      <div className="result-top"><div className="result-tabs" role="tablist" aria-label="Analysis views">{views.map(item => <Button key={item.id} role="tab" variant="ghost" className="result-tab" data-active={view === item.id} aria-selected={view === item.id} onClick={() => setView(item.id)}>{item.label}<span className="tab-count">{item.count}</span></Button>)}</div></div>
      {dirty && <div className="warning-banner"><TriangleAlert size={14}/><span>Inputs have changed. Findings below reflect the last analysis; run again to update.</span></div>}
      <div className="result-content" key={`${view}-${revision}`}>
       {view === 'analysis' && <>
        <div className="analysis-summary"><h2 className="section-title">{analysis.conflicts.length ? 'Potential regulatory incompatibilities' : 'No conflict detected'}</h2><span className="tag tag-success"><CheckCheck size={11}/>RUN {String(revision).padStart(2,'0')}</span></div>
        {analysis.integrity.needsReview > 0 && <div className="warning-banner"><ShieldCheck size={15}/><span><strong>Evidence needs review.</strong> {analysis.integrity.needsReview} of {analysis.integrity.total} citations are unverified. Findings indicate possible tensions, not confirmed legal conflicts.</span></div>}
        {analysis.conflicts.map((conflict, i) => <ConflictCard key={`${conflict.id}-${revision}`} conflict={conflict} index={i}/>)}
        {!analysis.conflicts.length && <div className="empty-state"><ShieldCheck size={32} strokeWidth={1.4}/><h3 className="section-title">No incompatible obligations detected</h3><p>{analysis.matches.length ? 'Matched rules do not establish an unresolved incompatibility in this specification.' : 'No regulatory rules matched this specification and jurisdiction selection.'}<br/>This is not a compliance certification; the rule library is limited.</p></div>}
        <Button variant="ghost" className="details-toggle mt-3" onClick={() => setShowInput(!showInput)} aria-expanded={showInput}><Fingerprint size={13}/>{showInput ? 'Hide' : 'Inspect'} matched specification <ChevronRight size={12}/></Button>{showInput && <div className="rule-item mt-3"><HighlightedSpec text={analysis.specification} facts={analysis.facts}/></div>}
       </>}
       {view === 'evidence' && <><div className="analysis-summary"><h2 className="section-title">Citation evidence register</h2><span className="tag">{analysis.integrity.percentage}% INTEGRITY</span></div><div className="evidence-counts"><span>{analysis.integrity.verified} VERIFIED</span><span>{analysis.integrity.needsReview} NEEDS REVIEW</span><span>{analysis.integrity.total} TOTAL CITATIONS</span></div>{analysis.evidence.map(e => <article className="evidence-item" key={e.id}><div className="item-top"><div><div className="trigger-label">{e.id} · {e.kind.toUpperCase()}</div><h3 className="item-title">{e.reference}</h3></div><span className="tag tag-warning">{e.status}</span></div><p className="legal-copy">{e.summary}</p><p className="legal-copy mt-3">{e.verificationNote}</p><a className="source-link mt-3" href={e.url} target="_blank" rel="noreferrer">Open official source<ExternalLink size={11}/></a></article>)}{!analysis.evidence.length && <p className="legal-copy">No citations in the current analysis.</p>}</>}
       {view === 'rules' && <><div className="analysis-summary"><h2 className="section-title">Matched regulatory rules</h2><span className="tag">{analysis.matches.length} MATCHED</span></div>{analysis.matches.map(m => <article className="rule-item" key={m.rule.id}><div className="item-top"><div><div className="trigger-label">{m.rule.id} · {m.rule.jurisdiction}</div><h3 className="item-title">{m.rule.title}</h3></div><span className={`tag ${m.excluded ? 'tag-success' : 'tag-warning'}`}>{m.excluded ? 'EXCLUDED' : m.rule.evidence.status}</span></div><div className="trigger-chips mb-4">{[...new Set(m.facts.map(f => f.text))].map(t => <mark key={t}>“{t}”</mark>)}</div><p className="legal-copy">{m.rule.obligation.description}</p><div className="detail-section"><div className="detail-title">Applicability conditions</div><ul className="step-list">{m.rule.conditions.map(c => <li key={c}>{c}</li>)}</ul></div><div className="detail-section"><div className="detail-title">Exception checks</div>{m.exceptions.length ? m.exceptions.map(e => <div className="exception-item" key={e.id}><p className="legal-copy">{e.description}</p><div className="exception-outcome">{e.outcome}</div></div>) : <p className="legal-copy">No encoded exceptions. Scope and exclusions require legal review.</p>}</div><div className="rule-ids mt-4">CONFLICT REFERENCES · {m.rule.conflictsWith.join(', ') || 'No paired rule references'}</div><a href={m.rule.evidence.url} className="source-link" target="_blank" rel="noreferrer">{m.rule.statute} {m.rule.provision}<ExternalLink size={11}/></a></article>)}{!analysis.matches.length && <p className="legal-copy">No matched rules for these inputs.</p>}</>}
       {view === 'responses' && <><div className="analysis-summary"><h2 className="section-title">Engineering response plan</h2><Sparkles size={15} className="text-primary"/></div>{analysis.recommendations.map((r,i) => <article className="rule-item" key={r.id}><div className="trigger-label">RESPONSE {String(i+1).padStart(2,'0')} · {r.ruleIds.join(', ')}</div><h3 className="item-title mb-3">{r.title}</h3><ul className="step-list">{r.steps.map(s => <li key={s}>{s}</li>)}</ul></article>)}{!analysis.recommendations.length && <p className="legal-copy">No engineering responses generated for unmatched rules.</p>}</>}
      </div>
     </section>
    </div>
    <footer className="footer"><span>LEXFORGE · RULE-BASED ANALYSIS · NO AI-GENERATED LEGAL CLAIMS</span><span>Decision support only. Not legal advice.</span></footer>
   </main>
  </div>
 </div>;
}
