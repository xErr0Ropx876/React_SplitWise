import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { AuthContext } from '../context/AuthContext';
import Login from '../pages/Login';

describe('Login Page', () => {
  test('renders email, password fields and Sign In button', () => {
    render(
      <GoogleOAuthProvider clientId="test-client-id">
        <AuthContext.Provider value={{ login: vi.fn(), loginWithGoogle: vi.fn(), isAuthenticated: false }}>
          <MemoryRouter>
            <Login />
          </MemoryRouter>
        </AuthContext.Provider>
      </GoogleOAuthProvider>
    );

    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();
  });
});
