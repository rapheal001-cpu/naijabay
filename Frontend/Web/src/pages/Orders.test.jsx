import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { vi } from 'vitest';

vi.mock('react-redux', () => ({
  useSelector: (fn) => fn({ auth: { isAuthenticated: true } }),
}));
vi.mock('@/hooks/UseShopQuery.js', () => ({
  useFetchOrders: () => ({ data: { results: [] }, isLoading: false, isError: false }),
}));
vi.mock('@/components/AppLayout.jsx', () => ({ default: ({ children }) => <div>{children}</div> }));

import Orders from './Orders.jsx';

test('shows empty orders state', () => {
  render(<MemoryRouter><Orders /></MemoryRouter>);
  expect(screen.getByText('My orders')).toBeInTheDocument();
  expect(screen.getByText('No orders yet.')).toBeInTheDocument();
});
