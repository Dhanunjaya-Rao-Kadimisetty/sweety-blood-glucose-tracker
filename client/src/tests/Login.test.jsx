import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import Login from '../pages/Login';

function renderLogin(authOverrides = {}) {
  const authValue = {
    user: null,
    loading: false,
    isAuthenticated: false,
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
    ...authOverrides,
  };

  return {
    authValue,
    ...render(
      <ToastProvider>
        <AuthContext.Provider value={authValue}>
          <MemoryRouter>
            <Login />
          </MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>
    ),
  };
}

describe('Login page', () => {
  test('toggles password visibility and fills demo credentials', async () => {
    const user = userEvent.setup();
    renderLogin();

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: /use demo/i }));
    expect(emailInput).toHaveValue('demo@sweety.health');
    expect(passwordInput).toHaveValue('DemoPassword123!');
  });

  test('shows validation alert when submitted empty and handles backend auth errors', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockRejectedValue({
      response: { data: { message: 'Invalid email or password.' } },
    });
    renderLogin({ login: loginMock });

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Please enter your email address.'
    );
    expect(loginMock).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText(/email address/i), 'alex@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(loginMock).toHaveBeenCalledWith({
      email: 'alex@example.com',
      password: 'wrongpass',
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password.'
    );
  });
});
