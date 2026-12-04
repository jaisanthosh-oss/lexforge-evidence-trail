import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Route } from '@/routes/index';
import * as engine from '@/lib/lexforge/engine';

const spec = 'Our broker-dealer keeps personal data in transaction records. Customers request deletion of personal records. We use WORM.';
const calculator = 'A calculator performs local arithmetic.';

function renderWorkspace() {
  const Workspace = Route.options.component;
  if (!Workspace) throw new Error('Workspace component missing');
  return render(<Workspace />);
}

const finishRun = async () => { await act(async () => { await vi.advanceTimersByTimeAsync(50); }); };
const stale = () => screen.queryByText(/Inputs have changed\./);

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Run Conflict Analysis dashboard flow', () => {
  it('runs the latest specification and jurisdictions and refreshes all result views', async () => {
    renderWorkspace();
    const analyze = vi.spyOn(engine, 'analyze');
    fireEvent.change(screen.getByRole('textbox'), { target: { value: spec } });
    fireEvent.click(screen.getByRole('button', { name: 'India' }));
    expect(stale()).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Run conflict analysis' }));
    expect(screen.getByRole('button', { name: 'Analysing specification…' })).toBeDisabled();
    expect(stale()).toBeInTheDocument();
    await finishRun();
    expect(analyze).toHaveBeenLastCalledWith(spec, ['EU', 'US']);
    expect(stale()).not.toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Trace reasoning' }));
    const conflict = screen.getByRole('article');
    expect(within(conflict).getByText('17-3-b · Not established')).toBeInTheDocument();
    expect(within(conflict).getByText('Use WORM or a compliant reconstructable audit trail for covered records.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Evidence/ }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getAllByText('NEEDS REVIEW', { exact: true })).toHaveLength(3);
    fireEvent.click(screen.getByRole('tab', { name: /Rules/ }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    expect(screen.getByText('“deletion”')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Responses/ }));
    expect(screen.getAllByRole('article')).toHaveLength(3);
    fireEvent.change(screen.getByRole('textbox'), { target: { value: calculator } });
    expect(stale()).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Run conflict analysis' }));
    await finishRun();
    expect(analyze).toHaveBeenLastCalledWith(calculator, ['EU', 'US']);
    expect(stale()).not.toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    for (const name of [/Evidence/, /Rules/, /Responses/]) {
      fireEvent.click(screen.getByRole('tab', { name }));
      expect(screen.queryAllByRole('article')).toHaveLength(0);
    }
  });

  it('preserves existing findings and stale warning on error, then successfully retries', async () => {
    renderWorkspace();
    const previousCount = screen.getAllByRole('article').length;
    fireEvent.change(screen.getByRole('textbox'), { target: { value: calculator } });
    vi.spyOn(engine, 'analyze').mockImplementationOnce(() => { throw new Error('Analysis test failure'); });
    fireEvent.click(screen.getByRole('button', { name: 'Run conflict analysis' }));
    await finishRun();
    expect(screen.getByRole('alert')).toHaveTextContent('Analysis test failure');
    expect(screen.getAllByRole('article')).toHaveLength(previousCount);
    expect(stale()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Run conflict analysis' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: 'Run conflict analysis' }));
    await finishRun();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(stale()).not.toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
  });
});