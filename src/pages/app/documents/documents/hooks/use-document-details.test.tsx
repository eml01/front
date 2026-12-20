import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import AppContext from '@/pages/app/context';
import { useDocumentDetails } from './use-document-details';
import { V4DocumentUserDocument } from '../types/documents.types';

jest.mock('react-i18next', () => {
  const t = (key: string) => key;
  return { useTranslation: () => ({ t }) };
});
jest.mock('@/utils', () => ({ convertUtcToTimezoneDateAndTime: (date: string) => date }));

const recipient = (overrides = {}): V4DocumentUserDocument => ({
  id: '1',
  employee: { recordId: '2', fullName: 'Test Employee' },
  file: 'https://example.test/document.pdf',
  sentAt: null,
  signedAt: null,
  ...overrides,
});

const Cells = ({ document }: { document: V4DocumentUserDocument }) => {
  const { columns } = useDocumentDetails();
  return (
    <>
      {columns.map((column: any, index) => (
        <div key={index} data-testid={`column-${index}`}>
          {column.render(index === 1 ? document.sentAt : undefined, document, 0)}
        </div>
      ))}
    </>
  );
};

const mount = (document: V4DocumentUserDocument) =>
  render(
    <AppContext.Provider value={{ state: { activeDepartment: {}, users: [], inactiveUsers: [] } } as any}>
      <Cells document={document} />
    </AppContext.Provider>,
  );

test('opens a generated PDF while retaining the unsent status', () => {
  const open = jest.spyOn(window, 'open').mockImplementation(() => null);
  const document = recipient({ pdfAvailable: true });
  const view = mount(document);

  expect(view.getByTestId('column-1').textContent).toBe('❌');
  fireEvent.click(view.getByRole('button'));
  expect(open).toHaveBeenCalledWith(document.file, '_blank');
  expect(document.sentAt).toBeNull();
  open.mockRestore();
});

test.each([
  [{ pdfAvailable: false }, false],
  [{}, false],
  [{ sentAt: '2026-07-28T13:48:00Z' }, true],
  [{ sentAt: '2026-07-28T13:48:00Z', pdfAvailable: false }, false],
])('uses availability with a fallback for older APIs: %j', (overrides, available) => {
  const view = mount(recipient(overrides));
  expect(Boolean(view.queryByRole('button'))).toBe(available);
});
