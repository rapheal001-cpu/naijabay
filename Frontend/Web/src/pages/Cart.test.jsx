import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

const { state } = vi.hoisted(() => ({
  state: { cart: { data: { items: [], subtotal: 0, delivery_fee: 0, total: 0, item_count: 0, has_issues: false }, isLoading: false, isError: false } },
}));

vi.mock('react-redux', () => ({
  useSelector: (fn) => fn({ auth: { isAuthenticated: true } }),
}));
vi.mock('@/hooks/UseShopQuery.js', () => ({
  useFetchCart: () => state.cart,
}));
vi.mock('@/hooks/UseShopMutation.js', () => ({
  useUpdateCartItemMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useRemoveCartItemMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useClearCartMutation: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock('@/components/AppLayout.jsx', () => ({ default: ({ children }) => <div>{children}</div> }));

import Cart from './Cart.jsx';

test('shows empty cart state', () => {
  state.cart = { data: { items: [], subtotal: 0, delivery_fee: 0, total: 0, item_count: 0, has_issues: false }, isLoading: false, isError: false };
  render(<MemoryRouter><Cart /></MemoryRouter>);
  expect(screen.getByText('Your cart is empty')).toBeInTheDocument();
});

test('shows cart item and checkout action', () => {
  state.cart = {
    data: {
      items: [{ product_id: 1, slug: 'phone', name: 'Test Phone', image: null, seller: 'seller1', unit_price: '5000.00', quantity: 1, stock: 3, line_total: '5000.00', available: true, issue: null }],
      subtotal: '5000.00', delivery_fee: '1500.00', total: '6500.00', item_count: 1, has_issues: false,
    },
    isLoading: false, isError: false,
  };
  render(<MemoryRouter><Cart /></MemoryRouter>);
  expect(screen.getByText('Test Phone')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /proceed to checkout/i })).toBeEnabled();
});
