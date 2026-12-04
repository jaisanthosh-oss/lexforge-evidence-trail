import type { MatchedFact } from '@/lib/lexforge/types';
export function HighlightedSpec({ text, facts }: { text: string; facts: MatchedFact[] }) {
 const spans: MatchedFact[] = [];
 for (const fact of [...facts].sort((a,b) => a.start - b.start || b.end - a.end)) {
  const last = spans.at(-1);
  if (!last || fact.start >= last.end) spans.push(fact);
 }
 let cursor = 0;
 const parts = spans.flatMap(f => {
  const before = text.slice(cursor, f.start); cursor = f.end;
  return [before, <mark key={`${f.start}-${f.end}`} title={`Matched fact: ${f.kind}`}>{text.slice(f.start, f.end)}</mark>];
 });
 return <div className="highlighted-spec">{parts}{text.slice(cursor)}</div>;
}
