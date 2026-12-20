import React from 'react';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AppContext from '@/pages/app/context';
import { getDocument } from '../api';
import { useDocument } from './use-document';

jest.mock('../api', () => ({ getDocument: jest.fn() }));

const Details = ({ visible }: { visible: boolean }) => {
  const { document } = useDocument('22527', visible);
  return <div>{document ? document.title : 'closed'}</div>;
};

test('loads details only when opened and refreshes availability on reopening', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, cacheTime: 0 } } });
  const tree = (visible: boolean) => (
    <QueryClientProvider client={client}>
      <AppContext.Provider value={{ state: { activeDepartmentId: '1' } } as any}>
        <Details visible={visible} />
      </AppContext.Provider>
    </QueryClientProvider>
  );
  (getDocument as jest.Mock).mockResolvedValue({ title: 'available' });
  const view = render(tree(false));
  expect(getDocument).not.toHaveBeenCalled();

  view.rerender(tree(true));
  expect(await view.findByText('available')).toBeTruthy();
  expect(getDocument).toHaveBeenCalledTimes(1);
  expect(getDocument).toHaveBeenCalledWith('22527');

  view.rerender(tree(false));
  (getDocument as jest.Mock).mockResolvedValue({ title: 'refreshed' });
  view.rerender(tree(true));
  expect(await view.findByText('refreshed')).toBeTruthy();
  expect(getDocument).toHaveBeenCalledTimes(2);
  client.clear();
});
