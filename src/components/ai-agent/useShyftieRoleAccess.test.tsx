/**
 * The legacy help drawer asks V4 whether the viewer's role may use Shyftie (Settings › IA):
 * hidden once V4 says no, kept while it has not answered or when the read fails.
 */

import api from '@/api';
import { act, render } from '@testing-library/react';
import React from 'react';
import { useShyftieRoleAccess } from './useShyftieRoleAccess';

jest.mock('@/api', () => ({ __esModule: true, default: jest.fn() }));

const mockedApi = (api as unknown) as jest.Mock;

function Probe({ departmentId, enabled }: { departmentId?: number; enabled: boolean }) {
  return <span data-testid="allowed">{String(useShyftieRoleAccess(departmentId, enabled))}</span>;
}

const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

describe('useShyftieRoleAccess', () => {
  beforeEach(() => mockedApi.mockReset());

  it('hides the assistant once V4 refuses the role', async () => {
    mockedApi.mockResolvedValue({ response: { assistant: false } });
    const { getByTestId } = render(<Probe departmentId={3572} enabled />);

    expect(getByTestId('allowed').textContent).toBe('true');
    await flush();

    expect(mockedApi).toHaveBeenCalledWith('shyftie/access?departmentId=3572');
    expect(getByTestId('allowed').textContent).toBe('false');
  });

  it('keeps it when V4 allows the role or cannot be read', async () => {
    mockedApi.mockRejectedValue(new Error('offline'));
    const { getByTestId } = render(<Probe departmentId={3572} enabled />);
    await flush();

    expect(getByTestId('allowed').textContent).toBe('true');
  });

  it('asks nothing for a plan without Shyftie', async () => {
    render(<Probe departmentId={3572} enabled={false} />);
    await flush();

    expect(mockedApi).not.toHaveBeenCalled();
  });
});
