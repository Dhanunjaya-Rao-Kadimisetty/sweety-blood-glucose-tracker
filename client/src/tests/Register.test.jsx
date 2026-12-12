import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Register from '../pages/Register';

function renderRegister(registerMock = vi.fn()) {
  return render(
    <ToastProvider>
      <AuthContext.Provider
        value={{
          user: null,
          loading: false,
          isAuthenticated: false,
          login: vi.fn(),
          register: registerMock,
          logout: vi.fn(),
        }}
      >
        <MemoryRouter>
          <Register />
        </MemoryRouter>
      </AuthContext.Provider>
    </ToastProvider>
  );
}

describe('Register page', () => {
  test('validates required name, minimum password length, and matching passwords', async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn();
    renderRegister(registerMock);

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByRole('alert')).toHaveTextContent('Full name is required.');

    await user.type(screen.getByLabelText(/full name/i), 'Maya Patel');
    await user.type(screen.getByLabelText(/email address/i), 'maya@example.com');
    await user.type(screen.getByLabelText(/^password$/i), '12345');
    await user.type(screen.getByLabelText(/^confirm password$/i), '12345');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Password must be at least 6 characters long.'
    );

    await user.clear(screen.getByLabelText(/^password$/i));
    await user.clear(screen.getByLabelText(/^confirm password$/i));
    await user.type(screen.getByLabelText(/^password$/i), 'Password123!');
    await user.type(screen.getByLabelText(/^confirm password$/i), 'Different123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Passwords do not match.'
    );
    expect(registerMock).not.toHaveBeenCalled();
  }, 15000);
});
