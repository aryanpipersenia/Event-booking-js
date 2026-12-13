import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage } from '../src/pages/LoginPage';
import { RegisterPage } from '../src/pages/RegisterPage';
import { AuthContext } from '../src/context/AuthContext';

function renderWithAuth(ui: React.ReactElement, overrides?: Partial<{
  login: ReturnType<typeof vi.fn>;
  register: ReturnType<typeof vi.fn>;
}>) {
  const login = overrides?.login ?? vi.fn();
  const register = overrides?.register ?? vi.fn();
  return {
    login,
    register,
    ...render(
      <MemoryRouter>
        <AuthContext.Provider
          value={{
            user: null,
            token: null,
            isLoading: false,
            login,
            register,
            logout: vi.fn(),
          }}
        >
          {ui}
        </AuthContext.Provider>
      </MemoryRouter>,
    ),
  };
}

describe('LoginPage & RegisterPage', () => {
  it('submits valid login credentials and displays API errors on failure', async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockRejectedValueOnce(new Error('Invalid email or password'));
    renderWithAuth(<LoginPage />, { login: loginMock });

    await user.type(screen.getByLabelText(/email/i), 'test@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(loginMock).toHaveBeenCalledWith('test@example.com', 'wrongpass');
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('validates registration password length client-side before calling API', async () => {
    const user = userEvent.setup();
    const registerMock = vi.fn();
    renderWithAuth(<RegisterPage />, { register: registerMock });

    await user.type(screen.getByLabelText(/full name/i), 'Aryan');
    await user.type(screen.getByLabelText(/email/i), 'aryan@example.com');
    await user.type(screen.getByLabelText(/password/i), 'short');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(registerMock).not.toHaveBeenCalled();
    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 8 characters/i);
  });
});

