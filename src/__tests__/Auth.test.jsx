/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import AuthPage from '../pages/AuthPage';
import { vi } from 'vitest';
import * as AuthContext from '../context/AuthContext';

describe('AuthPage Unit Tests', () => {
  let mockSignIn;
  let mockSignUp;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSignIn = vi.fn().mockResolvedValue({ error: null });
    mockSignUp = vi.fn().mockResolvedValue({ error: null });
    
    vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
      signIn: mockSignIn,
      signUp: mockSignUp,
    });
  });

  const renderAuthPage = () => {
    return render(
      <BrowserRouter>
        <AuthPage />
      </BrowserRouter>
    );
  };

  it('renders login form correctly by default', () => {
    renderAuthPage();
    expect(screen.getByText(/Welcome Back/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/username@rvu.edu.in/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Minimum 6 characters/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Access Account/i })).toBeInTheDocument();
  });

  it('triggers login success flow', async () => {
    renderAuthPage();
    const emailInput = screen.getByPlaceholderText(/username@rvu.edu.in/i);
    const passwordInput = screen.getByPlaceholderText(/Minimum 6 characters/i);
    const submitButton = screen.getByRole('button', { name: /Access Account/i });

    fireEvent.change(emailInput, { target: { value: 'student@rvu.edu.in' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });
    fireEvent.click(submitButton);

    expect(mockSignIn).toHaveBeenCalledWith('student@rvu.edu.in', 'password123');
    await waitFor(() => {
      // Upon successful mockSignIn, it would theoretically redirect, but since we mock, we assert state
      expect(submitButton).toBeDisabled(); // usually isLoading state handled inside
    });
  });

  it('displays error on failed login (Unauthorized case)', async () => {
    mockSignIn.mockResolvedValueOnce({ error: { message: 'Invalid credentials' } });
    
    renderAuthPage();
    fireEvent.change(screen.getByPlaceholderText(/username@rvu.edu.in/i), { target: { value: 'wrong@rvu.edu.in' } });
    fireEvent.change(screen.getByPlaceholderText(/Minimum 6 characters/i), { target: { value: 'wrongpass' } });
    fireEvent.click(screen.getByRole('button', { name: /Access Account/i }));

    await waitFor(() => {
      expect(screen.getByText(/Invalid credentials/i)).toBeInTheDocument();
    });
  });

  it('toggles to sign up and submits', async () => {
    renderAuthPage();
    fireEvent.click(screen.getByRole('button', { name: /create new account/i }));

    await waitFor(() => {
        expect(screen.getByRole('button', { name: /sign in here/i })).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/full name/i)).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/full name/i), { target: { value: 'John Doe' } });
    fireEvent.change(screen.getByPlaceholderText(/username@rvu.edu.in/i), { target: { value: 'john@rvu.edu.in' } });
    fireEvent.change(screen.getByPlaceholderText(/Minimum 6 characters/i), { target: { value: 'password123' } });
    
    fireEvent.click(screen.getByRole('button', { name: /initialize signup/i }));

    expect(mockSignUp).toHaveBeenCalledWith('john@rvu.edu.in', 'password123', {
        full_name: 'John Doe',
        role: 'user' // As seen in AuthPage logic
    });
  });
});
