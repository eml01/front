import React from 'react';
import { render, screen } from '@testing-library/react';
import { Modal } from 'antd';
import { showPayrollError } from './PayrollError';

let popup: jest.SpyInstance;
beforeEach(() => { popup = jest.spyOn(Modal, 'error').mockImplementation(() => ({ destroy: jest.fn(), update: jest.fn() })); });
afterEach(() => { popup.mockRestore(); });

test('hides server exception details and explains how to retry', async () => {
    await showPayrollError({ response: { status: 500, data: { message: 'SQLSTATE private query', errors: { trace: '/home/forge/private.php' } } } }, 'Export impossible');
    render(popup.mock.calls[0][0].content);
    expect(screen.getByText('Le serveur n’a pas pu terminer cette action.')).toBeTruthy();
    expect(screen.queryByText(/SQLSTATE|private.php/)).toBeNull();
    expect(screen.getByText(/Réessayez dans quelques instants/)).toBeTruthy();
});

test('explains uncertain network results without suggesting a blind duplicate write', async () => {
    await showPayrollError({ request: {} }, 'Enregistrement impossible');
    render(popup.mock.calls[0][0].content);
    expect(screen.getByText(/vérifier le résultat avant de relancer/)).toBeTruthy();
});

test('does not duplicate the payroll lock popup owned by the HTTP interceptor', async () => {
    await showPayrollError({ response: { status: 423, data: { payrollLock: { id: 1 } } } }, 'Enregistrement impossible');
    expect(popup).not.toHaveBeenCalled();
});

test('handles an unreadable export response without swallowing the error', async () => {
    const body: any = new Blob();
    body.text = jest.fn().mockRejectedValue(new Error('Unreadable blob'));
    await showPayrollError({ response: { status: 422, data: body } }, 'Export impossible');
    render(popup.mock.calls[0][0].content);
    expect(screen.getByText('Cette action n’a pas pu être terminée.')).toBeTruthy();
});

test('asks users to reconnect when their session expires', async () => {
    await showPayrollError({ response: { status: 401, data: { message: 'Unauthenticated.' } } }, 'Chargement impossible');
    render(popup.mock.calls[0][0].content);
    expect(screen.getByText('Reconnectez-vous, puis relancez l’action.')).toBeTruthy();
});
