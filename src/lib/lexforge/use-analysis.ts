import { useRef, useState } from 'react';
import { analyze } from './engine';
import type { Jurisdiction } from './types';

export function useAnalysis(initialSpecification: string, initialJurisdictions: Jurisdiction[]) {
  // The result is also the successful input snapshot: never advance it on failure.
  const [completed, setCompleted] = useState(() => ({
    analysis: analyze(initialSpecification, [...initialJurisdictions]),
    revision: 1,
  }));
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const isStale = (specification: string, jurisdictions: Jurisdiction[]) =>
    specification !== completed.analysis.specification ||
    jurisdictions.length !== completed.analysis.jurisdictions.length ||
    jurisdictions.some(id => !completed.analysis.jurisdictions.includes(id));

  const runAnalysis = async (specification: string, jurisdictions: Jurisdiction[]) => {
    if (inFlight.current || !specification.trim() || !jurisdictions.length) return false;
    const snapshot = { specification, jurisdictions: [...jurisdictions] };
    inFlight.current = true;
    setRunning(true);
    setError(null);
    try {
      // Yield through a paint before the synchronous engine starts.
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const result = analyze(snapshot.specification, snapshot.jurisdictions);
      setCompleted(previous => ({ analysis: result, revision: previous.revision + 1 }));
      return true;
    } catch (cause) {
      setError(`Analysis failed. Previous findings have been retained. ${cause instanceof Error ? cause.message : 'Please try again.'}`);
      return false;
    } finally {
      inFlight.current = false;
      setRunning(false);
    }
  };

  return { ...completed, running, error, isStale, runAnalysis };
}