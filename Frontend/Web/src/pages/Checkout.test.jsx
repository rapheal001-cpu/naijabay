import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

vi.mock('react-redux', () => ({ useSelector: (fn) => fn({ auth: { isAuthenticated: true } }) }));
vi.mock('@/hooks/UseShopQuery.js', () => ({
  useFetchCart: () => ({ data: { items: [{ product_id: 1, name: 'Phone', quantity: 1, line_total: '5000.00' }], subtotal: '5000.00', delivery_fee: '1500.00', total: '6500.00' }, isLoading: false }),
}));
vi.mock('@/hooks/UseShopMutation.js', () => ({
  useCheckoutMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useInitializeOrderPaymentMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock('@/components/AppLayout.jsx', () => ({ default: ({ children }) => <div>{children}</div> }));

import Checkout from './Checkout.jsx';

test('renders checkout form and summary', () => {
  render(<MemoryRouter><Checkout /></MemoryRouter>);
  expect(screen.getByText('Checkout')).toBeInTheDocument();
  expect(screen.getByText('Pay with Paystack')).toBeInTheDocument();
  expect(screen.getByText('Order summary')).toBeInTheDocument();
});
