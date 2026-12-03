import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { vi } from 'vitest';

vi.mock('@/service/axiosInstance', () => ({
  axiosInstance: {
    get: vi.fn(() => new Promise(() => {})),
  },
}));

import PaymentCallback from './PaymentCallback.jsx';

test('shows confirming state when a reference is present', () => {
  render(
    <MemoryRouter initialEntries={['/payment/callback?reference=TEST123']}>
      <Routes>
        <Route path="/payment/callback" element={<PaymentCallback />} />
      </Routes>
    </MemoryRouter>,
  );

  expect(screen.getByText('Confirming your payment…')).toBeInTheDocument();
});
