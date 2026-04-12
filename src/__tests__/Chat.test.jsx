/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import ChatPage from '../pages/ChatPage';
import { vi } from 'vitest';

const mockMessages = [
  { id: 1, user_id: 'user1', content: 'Hello World test message!', created_at: new Date().toISOString(), profiles: { full_name: 'John Doe', avatar_url: '' } },
];

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ eventId: '123' }),
    useNavigate: () => vi.fn()
  };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'user1', full_name: 'Test Setup User' },
  })
}));

const mockSupabaseQuery = vi.fn().mockResolvedValue({ data: mockMessages, error: null });
const mockInsert = vi.fn().mockResolvedValue({ error: null });

vi.mock('../api/supabase', () => ({
  supabase: {
    channel: () => ({
      on: () => ({
        subscribe: vi.fn()
      })
    }),
    removeChannel: vi.fn(),
    from: vi.fn((table) => {
      if (table === 'participation') {
        return {
          select: () => ({ eq: () => ({ eq: () => ({ single: vi.fn().mockResolvedValue({ data: { user_id: 'user1' }, error: null }) }) }) })
        };
      }
      if (table === 'events') {
        return {
          select: () => ({ eq: () => ({ single: vi.fn().mockResolvedValue({ data: { title: 'Test Chat Event', is_official: true }, error: null }) }) })
        };
      }
      if (table === 'messages') {
        return {
          select: () => ({ eq: () => ({ order: mockSupabaseQuery }) }),
          insert: mockInsert
        };
      }
      if (table === 'profiles') {
        return {
          select: () => ({ eq: () => ({ single: vi.fn().mockResolvedValue({ data: { full_name: 'John Doe', avatar_url: '' }, error: null }) }) })
        };
      }
      return { select: vi.fn() };
    })
  }
}));

describe('ChatPage Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.HTMLElement.prototype.scrollIntoView = vi.fn(); // mock scroll
  });

  const renderChatPage = () => {
    return render(
      <BrowserRouter>
        <ChatPage />
      </BrowserRouter>
    );
  };

  it('fetches and renders existing messages on mount', async () => {
    renderChatPage();
    await waitFor(() => {
      expect(screen.getByText('Hello World test message!')).toBeInTheDocument();
    });
  });

  it('allows user to send a new message successfully', async () => {
    renderChatPage();
    let input;
    await waitFor(() => {
      input = screen.getByPlaceholderText(/Share something/i);
      expect(input).toBeInTheDocument();
    });

    fireEvent.change(input, { target: { value: 'New Test Message' } });
    fireEvent.submit(input.closest('form'));

    expect(mockInsert).toHaveBeenCalledWith({
      event_id: '123',
      user_id: 'user1',
      content: 'New Test Message'
    });
  });
});
