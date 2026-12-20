import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';
import HrRulesV2Table from './HrRulesV2Table';
import RuleBuilderDrawer from './RuleBuilderDrawer';
import { IHrRuleV2 } from '../types';

jest.mock('@/hooks/use-app-state', () => ({ useAppState: () => ({ userCategories: [], sections: [], hrPartners: [] }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, fallback: string) => fallback || key }) }));
jest.mock('./ConditionRow', () => () => <div>Condition</div>);
jest.mock('./ActionRow', () => () => <div>Action</div>);

const rule = {
  id: 1, name: null, type: 'both', active: true, position: 1,
  conditions: [], actions: [{ action_type: 'add_code', scope: 'full_shift', hr_timesheet_code_id: 12,
    hr_timesheet_code: { id: 12, code: 'JO', name: 'Journée prestée' } }],
} as unknown as IHrRuleV2;

beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', { writable: true, value: jest.fn().mockImplementation(() => ({ matches: false, addListener: jest.fn(), removeListener: jest.fn() })) });
});

test.each(['click', 'keyboard', 'edit button'])('nameless rule keeps its displayed title via %s', async (entry) => {
  const onEdit = jest.fn();
  const onSubmit = jest.fn().mockResolvedValue(undefined);
  const view = render(<HrRulesV2Table rules={[rule]} loading={false} onEdit={onEdit} onDelete={() => {}} onMove={() => {}} />);
  const cell = view.container.querySelector('.rule-cell')!;
  if (entry === 'keyboard') fireEvent.keyDown(cell, { key: 'Enter' });
  else if (entry === 'edit button') fireEvent.click(view.container.querySelector('.ant-btn-primary')!);
  else fireEvent.click(cell);
  const draft = onEdit.mock.calls[0][0];
  expect(draft.name).toBe('add_code: JO — Journée prestée');
  expect(rule.name).toBeNull();
  view.unmount();
  const editor = render(<RuleBuilderDrawer visible initial={draft} onClose={() => {}} onSubmit={onSubmit} />);
  expect(editor.getByDisplayValue(draft.name)).toBeTruthy();
  expect(editor.getByText('Edit rule')).toBeTruthy();
  await act(async () => { fireEvent.click(editor.getByText('GLOBAL.SAVE')); });
  expect(onSubmit.mock.calls[0][0].name).toBe(draft.name);
});

test('custom name is preserved and create form does not inherit the previous rule', () => {
  const onEdit = jest.fn();
  const named = { ...rule, name: 'Mon nom personnalisé' };
  const table = render(<HrRulesV2Table rules={[named]} loading={false} onEdit={onEdit} onDelete={() => {}} onMove={() => {}} />);
  fireEvent.click(table.container.querySelector('.rule-cell')!);
  expect(onEdit.mock.calls[0][0].name).toBe(named.name);
  table.unmount();
  const editor = render(<RuleBuilderDrawer visible initial={named} onClose={() => {}} onSubmit={jest.fn()} />);
  expect(editor.getByDisplayValue(named.name)).toBeTruthy();
  editor.rerender(<RuleBuilderDrawer visible initial={null} onClose={() => {}} onSubmit={jest.fn()} />);
  expect(editor.queryByDisplayValue(named.name)).toBeNull();
  expect(editor.getByText('New rule')).toBeTruthy();
});

test('AI draft is a new rule and preserves its proposed name', () => {
  const { id, ...draft } = { ...rule, name: 'Proposition IA' };
  const view = render(<RuleBuilderDrawer visible initial={draft} onClose={() => {}} onSubmit={jest.fn()} />);
  expect(view.getByText('New rule')).toBeTruthy();
  expect(view.getByDisplayValue('Proposition IA')).toBeTruthy();
});
