import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen, fireEvent } from '@testing-library/react';
import SectionSplitCard from './SectionSplitCard';
import AppContext from '@/pages/app/context';
import * as api from '../api';

jest.mock('../api', () => ({ fetchConfig: jest.fn(), updateConfig: jest.fn() }));

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
    (api.updateConfig as jest.Mock).mockResolvedValue({ data: {} });
});

const mount = async (sections: any[] = []) => {
    let view: any;
    await act(async () => {
        view = render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '42', sections } } as any}>
                <SectionSplitCard />
            </AppContext.Provider>
        );
    });

    return view;
};

test('an establishment that has not asked for it reads one report whatever the section', async () => {
    (api.fetchConfig as jest.Mock).mockResolvedValue({ data: { config: { split_by_section: false } } });
    const { container } = await mount();
    expect(container.querySelector('.ant-switch-checked')).toBeNull();
    expect(screen.getByText(/couvrent tout l’établissement/)).toBeTruthy();
});

test('turning it on records the choice for the establishment', async () => {
    (api.fetchConfig as jest.Mock).mockResolvedValue({ data: { config: { split_by_section: false } } });
    const { container } = await mount([{ id: '1', name: 'U Express Alesia' }]);
    await act(async () => { fireEvent.click(container.querySelector('.ant-switch') as Element); });
    expect(api.updateConfig).toHaveBeenCalledWith('42', { split_by_section: true });
    expect(screen.getByText(/lue comme un établissement à part/)).toBeTruthy();
});

test('warns that the choice does nothing while the establishment has no section', async () => {
    (api.fetchConfig as jest.Mock).mockResolvedValue({ data: { config: { split_by_section: true } } });
    await mount();
    expect(screen.getByText('Aucune section n’est définie sur cet établissement.')).toBeTruthy();
});

test('an establishment without a payroll configuration yet does not split', async () => {
    (api.fetchConfig as jest.Mock).mockResolvedValue({ data: { config: null } });
    const { container } = await mount();
    expect(container.querySelector('.ant-switch-checked')).toBeNull();
});
