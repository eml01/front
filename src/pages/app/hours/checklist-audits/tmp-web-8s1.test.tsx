import { render } from '@testing-library/react';
import React from 'react';
import AuditModal from './components/AuditModal';
import { useChecklistAuditsTableColumns } from './hooks/use-checklist-audits-table-columns';
import { ChecklistAudit } from './types';

jest.mock('react-i18next', () => ({
  ...jest.requireActual('react-i18next'),
  useTranslation: () => ({ t: (key: string) => key }),
}));
// The same arrays on every call, as the real app state: the columns hook re-renders
// whenever `users` or `sections` change, so fresh ones would loop forever
const mockAppState = { users: [], sections: [], features: { old: [], new: [] }, activeDepartment: {} };
jest.mock('@/hooks/use-app-state', () => ({
  useAppState: () => mockAppState,
}));

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false, media: query, onchange: null, addListener: jest.fn(), removeListener: jest.fn(),
      addEventListener: jest.fn(), removeEventListener: jest.fn(), dispatchEvent: jest.fn(),
    }),
  });
});

const audit = {
  instance: {
    id: '1', checklistTemplateId: '9', shiftId: '2', shiftStartAt: null, shiftEndAt: null, clockingId: null,
    departmentId: '3', recordId: '42', status: 'completed', templateSnapshot: [], startedAt: '2026-10-22T10:00:00Z',
    completedAt: null, responses: [],
  },
  template: null,
  responses: [],
  startAt: null,
  endAt: null,
  context: null,
  summary: { totalItems: 0, completedItems: 0 },
} as unknown as ChecklistAudit;

test('the audit modal opens on an audit whose template was deleted', () => {
  render(<AuditModal audit={audit} onClose={jest.fn()} />);
  expect(document.body.textContent).toContain('#42');
});

test('the template column shows a dash when the template was deleted', () => {
  let columns: any[] = [];
  const Probe = () => {
    columns = useChecklistAuditsTableColumns([audit]);
    return null;
  };
  render(<Probe />);
  const column = columns.find((c: any) => c.title === 'GLOBAL.TEMPLATE');
  expect(column.render(null, audit)).toBe('-');
});

// A checklist set on a shift nobody is assigned to comes back without a person (WEB-8VN)
const unassignedAudit = { ...audit, instance: { ...audit.instance, recordId: null } } as ChecklistAudit;

test('the user column shows "not assigned" for a checklist without a person', () => {
  let columns: any[] = [];
  const Probe = () => {
    columns = useChecklistAuditsTableColumns([unassignedAudit]);
    return null;
  };
  render(<Probe />);
  const { container } = render(<>{columns.find((c: any) => c.title === 'GLOBAL.USER').render(null, unassignedAudit)}</>);
  expect(container.textContent).toContain('SHYFTS_MARKET.NOT_ASSIGNED');
});

test('the audit modal opens on a checklist without a person', () => {
  render(<AuditModal audit={unassignedAudit} onClose={jest.fn()} />);
  expect(document.body.textContent).toContain('SHYFTS_MARKET.NOT_ASSIGNED');
});
