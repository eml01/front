import React from 'react';
import { act } from 'react-dom/test-utils';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import axios from 'axios';
import moment from 'moment';
import ModalDeleteUserConfirmation from './ModalDeleteUserConfirmation';

jest.mock('axios', () => ({ delete: jest.fn() }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }), initReactI18next: { type: '3rdParty', init: () => undefined } }));

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
    (axios.delete as jest.Mock).mockResolvedValue({ data: 'OK' });
});

const mount = (countryCode: string) =>
    render(
        <MemoryRouter>
            <ModalDeleteUserConfirmation visible department={{ id: '7467', countryCode } as any} userId="306974" onClose={jest.fn()} />
        </MemoryRouter>,
    );

const archive = async () => {
    await act(async () => {
        fireEvent.click(screen.getByText('GLOBAL.REMOVE').closest('button') as Element);
    });
};

const pickReason = async (label: string) => {
    fireEvent.mouseDown(document.querySelector('.ant-select-selector')!);
    fireEvent.click(await screen.findByText(label, { selector: '.ant-select-item-option-content' }));
};

test.each(['FR', 'CH'])('archiving someone in %s records when they left, why, and a note', async (country) => {
    mount(country);
    // The day defaults to today: most people are archived the day they leave.
    expect(screen.getByText('USERS.EXIT.DATE')).toBeTruthy();
    await pickReason('USERS.EXIT.REASONS.resignation');
    fireEvent.change(screen.getByPlaceholderText('USERS.EXIT.NOTE_PLACEHOLDER'), { target: { value: 'Préavis effectué' } });
    await archive();

    expect(axios.delete).toHaveBeenCalledWith(expect.stringMatching(/\/v3\/users\/306974$/), {
        data: expect.objectContaining({ exit_date: moment().format('YYYY-MM-DD'), exit_reason: 'resignation', exit_note: 'Préavis effectué' }),
        params: { departmentId: '7467' },
    });
});

test('the reason cannot be left out', async () => {
    mount('FR');
    await archive();
    expect(axios.delete).not.toHaveBeenCalled();
});

test('an establishment that keeps no entrées et sorties archives as before', async () => {
    mount('BE');
    expect(screen.queryByText('USERS.EXIT.DATE')).toBeNull();
    await archive();

    const [, request] = (axios.delete as jest.Mock).mock.calls[0];
    expect(request.data.exit_date).toBeUndefined();
});
