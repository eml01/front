import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import EmployeeComment from './EmployeeComment';
import { saveEmployeeNote } from '../api';

jest.mock('../api', () => ({ saveEmployeeNote: jest.fn() }));
const saveNote = saveEmployeeNote as jest.Mock;

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
    jest.clearAllMocks();
});

const open = (props: Partial<React.ComponentProps<typeof EmployeeComment>> = {}) => {
    const view = render(
        <EmployeeComment departmentId="42" periodId={11} employeeId={7} comment="Initial" disabled={false} onSaved={jest.fn()} {...props} />,
    );
    const icon = view.container.querySelector('.comment-icon');
    if (icon) fireEvent.click(icon);

    return view;
};

test('the comment sits behind an icon and saves for the selected employee and period', async () => {
    saveNote.mockResolvedValue({});
    const onSaved = jest.fn();
    open({ onSaved });
    fireEvent.change(screen.getByLabelText('Commentaire du salarié'), { target: { value: 'Note individuelle' } });
    await act(async () => { fireEvent.click(screen.getByText('Enregistrer')); });
    expect(saveNote).toHaveBeenCalledWith('42', 11, 7, 'Note individuelle');
    expect(onSaved).toHaveBeenCalledTimes(1);
});

test('saving is offered only once the text has changed', () => {
    open();
    expect(screen.getByText('Enregistrer').closest('button')?.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Commentaire du salarié'), { target: { value: 'Autre chose' } });
    expect(screen.getByText('Enregistrer').closest('button')?.disabled).toBe(false);
});

test('an icon already carrying a comment is marked apart from an empty one', () => {
    const { container, unmount } = open();
    expect(container.querySelector('.comment-icon.has-comment')).toBeTruthy();
    unmount();
    const empty = open({ comment: null });
    expect(empty.container.querySelector('.comment-icon')).toBeTruthy();
    expect(empty.container.querySelector('.comment-icon.has-comment')).toBeNull();
});

test('the comment can be deleted outright', async () => {
    saveNote.mockResolvedValue({});
    const onSaved = jest.fn();
    open({ onSaved });
    fireEvent.click(screen.getByText('Supprimer'));
    // The removal is confirmed before it happens.
    expect(await screen.findByText('Supprimer ce commentaire ?')).toBeTruthy();
    const confirm = document.querySelector('.ant-popover-buttons .ant-btn-dangerous') as HTMLElement;
    await act(async () => { fireEvent.click(confirm); });
    expect(saveNote).toHaveBeenCalledWith('42', 11, 7, null);
    expect(onSaved).toHaveBeenCalledTimes(1);
});

test('there is nothing to delete before anything is written', () => {
    open({ comment: null });
    expect(screen.getByText('Supprimer').closest('button')?.disabled).toBe(true);
});

test('a closed period keeps the comment readable but not editable', () => {
    open({ disabled: true });
    expect((screen.getByLabelText('Commentaire du salarié') as HTMLTextAreaElement).disabled).toBe(true);
    expect(screen.queryByText('Enregistrer')).toBeNull();
});

test('a closed period with nothing written shows no icon at all', () => {
    const { container } = open({ disabled: true, comment: null });
    expect(container.querySelector('.comment-icon')).toBeNull();
    expect(container.innerHTML).toBe('');
});
