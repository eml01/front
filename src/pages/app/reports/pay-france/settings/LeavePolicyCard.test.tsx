import React from 'react';
import { act } from 'react-dom/test-utils';
import { render, screen, fireEvent } from '@testing-library/react';
import LeavePolicyCard from './LeavePolicyCard';
import AppContext from '@/pages/app/context';
import * as api from '../api';

jest.mock('../api', () => ({ fetchLeavePolicy: jest.fn(), saveLeavePolicy: jest.fn(), resetLeavePolicy: jest.fn() }));

beforeEach(() => {
    Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn(), addEventListener: jest.fn(), removeEventListener: jest.fn() })) });
});
beforeEach(() => {
    jest.clearAllMocks();
    (api.saveLeavePolicy as jest.Mock).mockResolvedValue({ data: {} });
    (api.resetLeavePolicy as jest.Mock).mockResolvedValue({ data: { reset: true } });
});

const mount = async () => {
    let view: any;
    await act(async () => {
        view = render(
            <AppContext.Provider value={{ state: { activeDepartmentId: '42' } } as any}>
                <LeavePolicyCard />
            </AppContext.Provider>
        );
    });

    return view;
};

const OUVRES = 'Jours ouvrés : 25 jours par an, 2,08 par mois';

/** Picks the unit the way a user does: nothing is chosen for them any more. */
const chooseUnit = async (label = OUVRES) => {
    await act(async () => { fireEvent.mouseDown(screen.getByLabelText('Unité')); });
    await act(async () => { fireEvent.click(screen.getByText(label)); });
};

const activate = async (container: HTMLElement) => {
    await act(async () => { fireEvent.click(container.querySelector('.ant-switch') as Element); });
};

test('lists every absence of the account, including those without a payroll mapping', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: {
        policy: { unit: 'ouvrables', reference_month: 6, start_date: '2026-06-01' },
        absence_types: [{ dayoff_type_id: 9, name: 'Formation' }],
    } });
    await mount();
    expect(screen.getByLabelText('Formation')).toBeTruthy();
});

test('prefills every absence, neutrally when its name says nothing', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: {
        policy: null,
        absence_types: [
            { dayoff_type_id: 9, name: 'REPOS hebdo', suggested_rule: 'assimilated' },
            { dayoff_type_id: 10, name: 'Congé spécial', suggested_rule: null },
        ],
    } });
    await mount();
    expect(screen.getByLabelText('REPOS hebdo').closest('.ant-form-item')?.textContent).toContain('Assimilée à du travail pour les CP');
    // No empty field left to fill: the neutral rule takes nothing away from anyone.
    const unknown = screen.getByLabelText('Congé spécial').closest('.ant-form-item');
    expect(unknown?.querySelector('.ant-select-selection-item')?.textContent).toBe('Assimilée à du travail pour les CP');
    // It still says the name was not recognised, so nobody mistakes it for a decision.
    expect(unknown?.textContent).toContain('Absence non reconnue');
    expect(api.saveLeavePolicy).not.toHaveBeenCalled();
    // Nothing recorded yet, so the card invites the first setup.
    expect(screen.getByText('Activer le suivi des congés')).toBeTruthy();
});

test('keeps saved rules while prefilling newly recognized absences', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: {
        policy: { unit: 'ouvrables', reference_month: 6, start_date: '2026-06-01', absence_rules: { '9': 'assimilated' } },
        absence_types: [
            { dayoff_type_id: 9, name: 'MALADIE', suggested_rule: 'ordinary_sickness' },
            { dayoff_type_id: 10, name: 'RTT', suggested_rule: 'assimilated' },
        ],
    } });
    await mount();
    expect(screen.getByLabelText('MALADIE').closest('.ant-form-item')?.textContent).toContain('Assimilée à du travail pour les CP');
    expect(screen.getByLabelText('RTT').closest('.ant-form-item')?.textContent).toContain('Assimilée à du travail pour les CP');
    expect(api.saveLeavePolicy).not.toHaveBeenCalled();
});

test('explains locked calculation settings and still submits the editable ones', async () => {
    const policy = { unit: 'ouvrables', reference_month: 6, start_date: '2026-08-01', working_weekdays: [1, 2, 3, 4, 5], leave_weekdays: [1, 2, 3, 4, 5, 6], absence_rules: { '9': 'assimilated' } };
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy, policy_locked: true, absence_types: [{ dayoff_type_id: 9, name: 'Formation', suggested_rule: 'assimilated' }] } });
    await mount();
    expect(screen.getByText('Des droits à congés ont déjà été enregistrés.')).toBeTruthy();
    for (const label of ['Unité', 'Premier mois de la période de référence', 'Calendrier collectif ouvré', 'Six jours ouvrables (hors repos hebdomadaire)']) {
        expect(screen.getByLabelText(label).hasAttribute('disabled')).toBe(true);
    }
    const takeover = screen.getByLabelText('Date de début du calcul automatique') as HTMLInputElement;
    expect(takeover.hasAttribute('disabled')).toBe(false);
    expect(takeover.value).toBe('01/08/2026');
    expect(screen.getByLabelText('Formation').hasAttribute('disabled')).toBe(false);
    await act(async () => { fireEvent.click(screen.getByText('Enregistrer')); });
    expect(api.saveLeavePolicy).toHaveBeenCalledWith('42', { ...policy, carryover_months: null });
});

test('says plainly that a filled-in form is not a recorded one', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: null, absence_types: [] } });
    const { container } = await mount();
    // Every field carries a default, so only this says whether anything is recorded.
    expect(container.querySelector('.ant-switch-checked')).toBeNull();
    expect(screen.getByText(/Suivi des congés payés désactivé/)).toBeTruthy();
    expect(screen.getByText(/Rien n’est enregistré tant que le suivi n’est pas activé/)).toBeTruthy();
});

test('the switch records the rules on screen and turns the tracking on', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: null, absence_types: [] } });
    const { container } = await mount();
    await chooseUnit();
    await activate(container);
    expect(api.saveLeavePolicy).toHaveBeenCalledTimes(1);
    expect((api.saveLeavePolicy as jest.Mock).mock.calls[0][1]).toMatchObject({ unit: 'ouvres', reference_month: 6 });
    expect(container.querySelector('.ant-switch-checked')).toBeTruthy();
    expect(screen.getByText(/Suivi des congés payés activé/)).toBeTruthy();
});

test('activating says the counters were built, without sending anybody to a report', async () => {
    // Saving the rules used to record the rules and nothing else: the ledger stayed empty until
    // somebody happened to open the Congés payés tab, and no screen said so.
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: null, absence_types: [] } });
    (api.saveLeavePolicy as jest.Mock).mockResolvedValue({ data: { prepared: { employees: 12, issues: [] } } });
    const { container } = await mount();
    await chooseUnit();
    await activate(container);
    expect(screen.getByText(/Compteurs calculés pour 12 salarié\(s\)/)).toBeTruthy();
});

test('and names the salariés whose leave could not be deducted, without hiding the rest', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: null, absence_types: [] } });
    (api.saveLeavePolicy as jest.Mock).mockResolvedValue({
        data: { prepared: { employees: 10, issues: [{ employee_id: 7, employee_name: 'Camille Martin', messages: ['Solde insuffisant'] }] } },
    });
    const { container } = await mount();
    await chooseUnit();
    await activate(container);
    expect(screen.getByText(/Compteurs calculés pour 10 salarié\(s\)/)).toBeTruthy();
    expect(screen.getByText(/1 salarié\(s\) gardent leurs droits acquis/)).toBeTruthy();
});

test('a takeover with no full month behind it says there is nothing to calculate yet', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: null, absence_types: [] } });
    (api.saveLeavePolicy as jest.Mock).mockResolvedValue({ data: { prepared: { employees: 0, issues: [] } } });
    const { container } = await mount();
    await chooseUnit();
    await activate(container);
    expect(screen.getByText(/Aucun compteur à calculer pour le moment/)).toBeTruthy();
});

test('nothing is activated until the unit of the payslips has been chosen', async () => {
    // The unit cannot be changed once rights exist. A default of ouvrables let an establishment
    // that counts in ouvrés switch the tracking on without noticing, and the only way back was to
    // erase every counter and re-enter each salarié's solde de départ.
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: null, absence_types: [] } });
    const { container } = await mount();
    expect(screen.getByText('Choisir l’unité')).toBeTruthy();
    expect(screen.getByText(/Elle devient définitive dès que des droits sont enregistrés/)).toBeTruthy();

    await activate(container);

    expect(api.saveLeavePolicy).not.toHaveBeenCalled();
    expect(container.querySelector('.ant-switch-checked')).toBeNull();
    expect(await screen.findByText('Choisissez l’unité de vos bulletins de paie.')).toBeTruthy();
});

test('each unit says how many days it grants, so the payslip can be compared at a glance', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: null, absence_types: [] } });
    await mount();
    await act(async () => { fireEvent.mouseDown(screen.getByLabelText('Unité')); });
    expect(screen.getByText('Jours ouvrables : 30 jours par an, 2,5 par mois')).toBeTruthy();
    expect(screen.getByText(OUVRES)).toBeTruthy();
});

test('a recorded policy keeps its own unit', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: {
        policy: { unit: 'ouvres', reference_month: 6, start_date: '2026-06-01', working_weekdays: [1, 2, 3, 4, 5], leave_weekdays: [1, 2, 3, 4, 5, 6] },
        policy_locked: true,
        absence_types: [],
    } });
    await mount();
    expect(screen.getByText(OUVRES)).toBeTruthy();
    // Locked, so the warning about it becoming final has nothing left to warn about.
    expect(screen.queryByText(/Elle devient définitive/)).toBeNull();
});

test('turning the tracking off says what it erases and asks for the word', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: {
        policy: { unit: 'ouvrables', reference_month: 6, start_date: '2026-06-01' },
        policy_locked: true,
        recorded: { employees: 12, lots: 18, movements: 240 },
        absence_types: [],
    } });
    const { container } = await mount();
    const toggle = container.querySelector('.ant-switch') as HTMLButtonElement;
    expect(toggle.classList.contains('ant-switch-checked')).toBe(true);
    await act(async () => { fireEvent.click(toggle); });

    // The warning counts the real rights rather than speaking in general.
    expect(screen.getByText(/12 salarié\(s\), soit 18 période\(s\) d’acquisition et 240 mouvement\(s\)/)).toBeTruthy();
    expect(screen.getByText(/Les rapports déjà clôturés gardent les chiffres figés/)).toBeTruthy();

    // A misclick cannot erase anything: the word has to be typed.
    const confirm = screen.getByText('Tout réinitialiser').closest('button') as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    await act(async () => { fireEvent.click(confirm); });
    expect(api.resetLeavePolicy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Confirmation de la réinitialisation'), { target: { value: 'REINITIALISER' } });
    await act(async () => { fireEvent.click(screen.getByText('Tout réinitialiser').closest('button') as Element); });
    expect(api.resetLeavePolicy).toHaveBeenCalledWith('42');
    expect(container.querySelector('.ant-switch-checked')).toBeNull();
});

test('keeps every calculation setting editable before rights exist', async () => {
    (api.fetchLeavePolicy as jest.Mock).mockResolvedValue({ data: { policy: null, policy_locked: false, absence_types: [] } });
    await mount();
    expect(screen.getByLabelText('Unité').hasAttribute('disabled')).toBe(false);
    expect(screen.getByLabelText('Premier mois de la période de référence').hasAttribute('disabled')).toBe(false);
    expect(screen.queryByText('Des droits à congés ont déjà été enregistrés.')).toBeNull();
});
