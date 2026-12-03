import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';

vi.mock('react-redux', () => ({ useSelector: (fn) => fn({ auth: { isAuthenticated: true } }) }));
vi.mock('@/hooks/UseShopQuery.js', () => ({
  useFetchOrder: () => ({
    data: {
      reference: 'NB-TEST123', payment_status: 'unpaid', status: 'pending', total: '6500.00',
      subtotal: '5000.00', delivery_fee: '1500.00', can_pay: true, can_cancel: true,
      recipient_name: 'Test', phone: '+2348012345678', address: '123 St', state: 'lagos',
      items: [{ id: 1, product_name: 'Phone', product_slug: 'phone', quantity: 1, status: 'pending', line_total: '5000.00' }],
    },
    isLoading: false, isError: false,
  }),
}));
vi.mock('@/hooks/UseShopMutation.js', () => ({
  useCancelOrderMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useInitializeOrderPaymentMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('@/components/AppLayout.jsx', () => ({ default: ({ children }) => <div>{children}</div> }));

import OrderDetail from './OrderDetail.jsx';

test('renders order detail with pay and cancel actions', () => {
  render(
    <MemoryRouter initialEntries={['/orders/NB-TEST123']}>
      <Routes><Route path="/orders/:reference" element={<OrderDetail />} /></Routes>
    </MemoryRouter>,
  );
  expect(screen.getByText('Order NB-TEST123')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /pay now/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
});
