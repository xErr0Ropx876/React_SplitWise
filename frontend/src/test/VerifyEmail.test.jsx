import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import VerifyEmail from '../pages/VerifyEmail';

describe('VerifyEmail Page', () => {
  test('renders 6 OTP inputs and enables submit when 6 digits are pasted', () => {
    const verifyEmail = vi.fn();
    render(
      <AuthContext.Provider value={{ verifyEmail, resendVerification: vi.fn() }}>
        <MemoryRouter initialEntries={[{ pathname: '/verify-email', state: { email: 'test@example.com' } }]}>
          <VerifyEmail />
        </MemoryRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText('Verify Your Email')).toBeInTheDocument();
    expect(screen.getByText('test@example.com')).toBeInTheDocument();

    const inputs = screen.getAllByRole('textbox');
    expect(inputs).toHaveLength(6);

    const submitBtn = screen.getByRole('button', { name: /Verify Email/i });
    expect(submitBtn).toBeDisabled();

    fireEvent.paste(inputs[0], {
      clipboardData: { getData: () => '123456' },
    });

    expect(submitBtn).not.toBeDisabled();
  });
});
