import React from 'react';
import { act, render } from '@testing-library/react';
import AppContext from '@/pages/app/context';
import FrancePayrollGate from './FrancePayrollGate';
import { fetchFranceAccess } from '../api';
jest.mock('../api', () => ({ fetchFranceAccess: jest.fn() }));
jest.mock('@/pages/app/context', () => ({
    __esModule: true, default: require('react').createContext({ state: {} }),
}));
jest.mock('antd', () => ({
    Spin: () => <span>Vérification</span>,
    Alert: ({ message }: any) => <span>{message}</span>,
}));
const access = fetchFranceAccess as jest.Mock;
const view = (department: string) => (
    <AppContext.Provider value={{ state: { activeDepartmentId: department } } as any}>
        <FrancePayrollGate><span>Paie confidentielle</span></FrancePayrollGate>
    </AppContext.Provider>
);

test('does not mount payroll until the server grants access', async () => {
    let resolve: (value: any) => void = () => {};
    access.mockImplementation(() => new Promise((done) => { resolve = done; }));
    const { queryByText } = render(view('42'));
    expect(queryByText('Paie confidentielle')).toBeNull();
    await act(async () => { resolve({}); });
    expect(queryByText('Paie confidentielle')).not.toBeNull();
});

test('a denied account never mounts payroll', async () => {
    access.mockRejectedValue({ response: { status: 403 } });
    const { queryByText } = render(view('43'));
    await act(async () => {});
    expect(queryByText('Paie confidentielle')).toBeNull();
    expect(queryByText('Ce rapport est réservé aux comptes France et aux utilisateurs habilités.')).not.toBeNull();
});

test('switching accounts hides payroll immediately and ignores stale authorization', async () => {
    const resolvers: Record<string, (value: any) => void> = {};
    access.mockImplementation((department: string) => new Promise((done) => { resolvers[department] = done; }));
    const { rerender, queryByText } = render(view('42'));
    rerender(view('43'));
    await act(async () => { resolvers['42']({}); });
    expect(queryByText('Paie confidentielle')).toBeNull();
    await act(async () => { resolvers['43']({}); });
    expect(queryByText('Paie confidentielle')).not.toBeNull();
});
