import React from 'react';
import { act } from 'react-dom/test-utils';
import { fireEvent, render } from '@testing-library/react';
import ConditionRow from './ConditionRow';
import { IHrRuleV2Condition } from '../types';

jest.mock('@/hooks/use-app-state', () => ({ useAppState: () => ({ userCategories: [], sections: [], features: [] }) }));
jest.mock('@/utils', () => ({ hasFeature: () => false }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, fallback: string) => fallback || key }) }));
jest.mock('../hooks/useAvailableCodes', () => ({ useAvailableCodes: () => ({ codes: [{ id: 1, code: 'CP', name: 'Congés payés' }], loading: false }) }));

const base: IHrRuleV2Condition = { group_id: 0, position: 0, condition_type: 'duration_week', operator: 'gt', value_json: { hours: 36.5 } };

beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn() })) });
});

test('existing weekly rules have no absence selection and can select a payroll code', async () => {
  const onChange = jest.fn();
  const view = render(<ConditionRow condition={base} onChange={onChange} onRemove={() => {}} />);
  expect(view.getByText('Aucune absence')).toBeTruthy();
  expect(onChange).not.toHaveBeenCalled();
  await act(async () => { fireEvent.mouseDown(view.getByLabelText('Absences incluses', { selector: 'input' })); });
  await act(async () => { fireEvent.click(view.getByText('Certains codes d’absence')); });
  view.rerender(<ConditionRow condition={{ ...base, value_json: { ...base.value_json, absence_mode: 'selected' } }} onChange={onChange} onRemove={() => {}} />);
  const input = view.getByLabelText('Codes d’absence à inclure dans le total hebdomadaire', { selector: 'input' });
  await act(async () => { fireEvent.mouseDown(input); });
  await act(async () => { fireEvent.click(view.getByText('CP — Congés payés')); });
  expect(onChange).toHaveBeenLastCalledWith({ ...base, value_json: { hours: 36.5, absence_mode: 'selected', absence_codes: ['CP'] } });
});

test('saved absence codes survive switching to a contractual threshold and can be removed', async () => {
  const condition = { ...base, value_json: { hours: 36.5, absence_codes: ['CP'] } };
  const onChange = jest.fn();
  const view = render(<ConditionRow condition={condition} onChange={onChange} onRemove={() => {}} />);
  await act(async () => { fireEvent.mouseDown(view.container.querySelector('.threshold-mode .ant-select-selector')!); });
  await act(async () => { fireEvent.click(view.getByText('Heures contractuelles / semaine')); });
  expect(onChange).toHaveBeenLastCalledWith({ ...base, value_json: { use_contract: true, absence_codes: ['CP'] } });
  await act(async () => { fireEvent.click(view.container.querySelector('.ant-select-selection-item-remove')!); });
  expect(onChange).toHaveBeenLastCalledWith({ ...base, value_json: { hours: 36.5, absence_codes: [] } });
});

test('daily conditions do not offer weekly absence configuration', () => {
  const view = render(<ConditionRow condition={{ ...base, condition_type: 'duration_day' }} onChange={() => {}} onRemove={() => {}} />);
  expect(view.queryByLabelText('Codes d’absence à inclure dans le total hebdomadaire')).toBeNull();
});


test('all codes is explicit, clears selected codes and survives threshold changes', async () => {
  const onChange = jest.fn();
  const condition = { ...base, value_json: { hours: 36.5, absence_codes: ['CP', 'FRP'] } };
  const view = render(<ConditionRow condition={condition} onChange={onChange} onRemove={() => {}} />);
  expect(view.getByText('Certains codes d’absence')).toBeTruthy();
  await act(async () => { fireEvent.mouseDown(view.getByLabelText('Absences incluses', { selector: 'input' })); });
  await act(async () => { fireEvent.click(view.getByText('Tous les codes d’absence')); });
  const all = { ...base, value_json: { hours: 36.5, absence_mode: 'all', absence_codes: [] } };
  expect(onChange).toHaveBeenLastCalledWith(all);
  view.rerender(<ConditionRow condition={all} onChange={onChange} onRemove={() => {}} />);
  expect(view.queryByLabelText('Codes d’absence à inclure dans le total hebdomadaire', { selector: 'input' })).toBeNull();
  await act(async () => { fireEvent.mouseDown(view.container.querySelector('.threshold-mode .ant-select-selector')!); });
  await act(async () => { fireEvent.click(view.getByText('Heures contractuelles / semaine')); });
  expect(onChange).toHaveBeenLastCalledWith({ ...base, value_json: { use_contract: true, absence_mode: 'all', absence_codes: [] } });
  await act(async () => { fireEvent.mouseDown(view.getByLabelText('Absences incluses', { selector: 'input' })); });
  await act(async () => { fireEvent.click(view.getByText('Aucune absence')); });
  expect(onChange).toHaveBeenLastCalledWith({ ...base, value_json: { hours: 36.5, absence_mode: 'none', absence_codes: [] } });
});
