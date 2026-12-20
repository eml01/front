import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import ExportRecipients from './ExportRecipients';

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn() })) });
});

const TEAM = [
    { id: 5, name: 'DURAND Hélène' },
    { id: 9, name: 'MARTIN Paul' },
    { id: 12, name: 'PETIT Awa' },
];

const mount = (employees = TEAM) => {
    const onConfirm = jest.fn();
    render(<ExportRecipients title="Exporter : CSV" employees={employees} onCancel={jest.fn()} onConfirm={onConfirm} />);

    return onConfirm;
};

const exportButton = () => screen.getByText('Exporter').closest('button') as HTMLButtonElement;

test('everybody in the report goes out unless somebody narrows it down', () => {
    const onConfirm = mount();
    expect(screen.getByText('Tous les salariés du rapport (3)')).toBeTruthy();
    fireEvent.click(exportButton());
    expect(onConfirm).toHaveBeenCalledWith(null);
});

test('the salariés left ticked are the file', () => {
    const onConfirm = mount();
    fireEvent.click(screen.getByText('Choisir les salariés'));
    // Every box starts ticked: leaving one person out is one click, not three.
    expect(screen.getByText('3 sur 3')).toBeTruthy();
    fireEvent.click(screen.getByText('MARTIN Paul'));
    fireEvent.click(exportButton());
    expect(onConfirm).toHaveBeenCalledWith([5, 12]);
});

test('every box still ticked is the whole report', () => {
    const onConfirm = mount();
    fireEvent.click(screen.getByText('Choisir les salariés'));
    fireEvent.click(exportButton());
    expect(onConfirm).toHaveBeenCalledWith(null);
});

test('a file with nobody in it cannot be asked for', () => {
    const onConfirm = mount();
    fireEvent.click(screen.getByText('Choisir les salariés'));
    fireEvent.click(screen.getByText('Tout décocher'));
    expect(exportButton().disabled).toBe(true);
    fireEvent.click(exportButton());
    expect(onConfirm).not.toHaveBeenCalled();
});

test('a long list is searched by name, and ticking reaches only the names found', () => {
    const many = [...TEAM, ...Array.from({ length: 10 }, (_, index) => ({ id: 100 + index, name: `SALARIÉ ${index}` }))];
    const onConfirm = mount(many);
    fireEvent.click(screen.getByText('Choisir les salariés'));
    fireEvent.click(screen.getByText('Tout décocher'));
    fireEvent.change(screen.getByPlaceholderText('Rechercher un salarié'), { target: { value: 'mar' } });
    expect(screen.queryByText('DURAND Hélène')).toBeNull();
    fireEvent.click(screen.getByText('Tout cocher'));
    fireEvent.click(exportButton());
    expect(onConfirm).toHaveBeenCalledWith([9]);
});

test('a short list needs no search', () => {
    mount();
    fireEvent.click(screen.getByText('Choisir les salariés'));
    expect(screen.queryByPlaceholderText('Rechercher un salarié')).toBeNull();
});
