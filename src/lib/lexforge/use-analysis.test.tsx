import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as engine from './engine';
import { useAnalysis } from './use-analysis';

const spec = 'Our broker-dealer keeps personal data in transaction records. Customers request deletion of personal records. We use WORM.';
const calculator = 'A calculator performs local arithmetic.';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('Analysis execution state', () => {
  it('completes even when the preview does not deliver animation frames', async () => {
    const frame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
    const { result } = renderHook(() => useAnalysis(spec, ['EU', 'US']));
    await act(async () => { expect(await result.current.runAnalysis(calculator, ['EU'])).toBe(true); });
    expect(frame).not.toHaveBeenCalled();
    expect(result.current.analysis.specification).toBe(calculator);
    expect(result.current.analysis.matches).toHaveLength(0);
    expect(result.current.isStale(calculator, ['EU'])).toBe(false);
    expect(result.current.running).toBe(false);
  });

  it('uses current inputs and atomically replaces every result and the successful snapshot', async () => {
    const { result } = renderHook(() => useAnalysis(calculator, ['EU', 'US']));
    expect(result.current.isStale(spec, ['EU', 'US'])).toBe(true);
    await act(async () => { await result.current.runAnalysis(spec, ['EU', 'US']); });
    expect(result.current.analysis).toEqual(engine.analyze(spec, ['EU', 'US']));
    expect(result.current.analysis.conflicts).toHaveLength(1);
    expect(result.current.analysis.matches.map(m => m.rule.id)).toContain('US-SEC-17A4');
    expect(result.current.analysis.facts.some(f => f.text === 'deletion')).toBe(true);
    expect(result.current.analysis.conflicts[0]?.exceptions.length).toBeGreaterThan(0);
    expect(result.current.analysis.recommendations.length).toBeGreaterThan(0);
    expect(result.current.isStale(spec, ['EU', 'US'])).toBe(false);
    expect(result.current.revision).toBe(2);
  });

  it('marks specification and jurisdiction changes stale and clears them after success', async () => {
    const { result } = renderHook(() => useAnalysis(spec, ['EU', 'US']));
    expect(result.current.isStale(calculator, ['EU', 'US'])).toBe(true);
    expect(result.current.isStale(spec, ['EU'])).toBe(true);
    expect(result.current.isStale(spec, ['US', 'EU'])).toBe(false);
    await act(async () => { await result.current.runAnalysis(spec, ['EU']); });
    expect(result.current.analysis.conflicts).toHaveLength(0);
    expect(result.current.analysis.matches.some(m => m.rule.jurisdiction === 'US')).toBe(false);
    expect(result.current.isStale(spec, ['EU'])).toBe(false);
  });

  it('exposes progress, prevents duplicate runs and preserves edits made during a run as stale', async () => {
    const { result } = renderHook(() => useAnalysis(calculator, ['EU']));
    let pending: Promise<boolean> | undefined;
    const selected: Array<'EU' | 'US'> = ['EU', 'US'];
    act(() => { pending = result.current.runAnalysis(spec, selected); });
    expect(result.current.running).toBe(true);
    selected.pop();
    await act(async () => { expect(await result.current.runAnalysis(calculator, ['EU'])).toBe(false); });
    await act(async () => { await pending; });
    expect(result.current.running).toBe(false);
    expect(result.current.revision).toBe(2);
    expect(result.current.analysis.jurisdictions).toEqual(['EU', 'US']);
    expect(result.current.isStale(calculator, ['EU'])).toBe(true);
  });

  it('retains findings and snapshot on failure, reports the error, and permits retry', async () => {
    const { result } = renderHook(() => useAnalysis(spec, ['EU', 'US']));
    const previous = result.current.analysis;
    vi.spyOn(engine, 'analyze').mockImplementationOnce(() => { throw new Error('Engine unavailable'); });
    await act(async () => { expect(await result.current.runAnalysis(calculator, ['EU'])).toBe(false); });
    expect(result.current.analysis).toBe(previous);
    expect(result.current.revision).toBe(1);
    expect(result.current.error).toContain('Engine unavailable');
    expect(result.current.running).toBe(false);
    expect(result.current.isStale(calculator, ['EU'])).toBe(true);
    await act(async () => { await result.current.runAnalysis(calculator, ['EU']); });
    expect(result.current.error).toBeNull();
    expect(result.current.isStale(calculator, ['EU'])).toBe(false);
  });

  it('returns deterministic results for repeated inputs and different results for different inputs', async () => {
    const { result } = renderHook(() => useAnalysis(spec, ['EU', 'US']));
    const previous = result.current.analysis;
    await act(async () => { await result.current.runAnalysis(spec, ['EU', 'US']); });
    expect(result.current.analysis).toEqual(previous);
    await act(async () => { await result.current.runAnalysis(calculator, ['EU', 'US']); });
    expect(result.current.analysis.matches).toHaveLength(0);
    expect(result.current.analysis.conflicts).toHaveLength(0);
    expect(result.current.analysis.recommendations).toHaveLength(0);
  });
});