/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import { vi } from 'vitest';
import * as AuthContext from '../context/AuthContext';
import HomePage from '../pages/HomePage';
import CreateEventPage from '../pages/CreateEventPage';
import EventDetailPage from '../pages/EventDetailPage';

// Mock Supabase
const mockInsert = vi.fn();

vi.mock('../api/supabase', () => ({
  supabase: {
    from: vi.fn((table) => {
      // Create a chainable builder that returns resolved promises at the end of the chain.
      const builder = {
        insert: mockInsert,
      };
      
      builder.select = vi.fn((selector, options) => {
        builder._selector = selector;
        builder._options = options;
        return builder;
      });
      
      builder.eq = vi.fn(() => builder);
      builder.order = vi.fn(() => builder);
      
      builder.single = vi.fn(() => {
        if (table === 'events') {
          return Promise.resolve({
            data: { id: 'e1', title: 'Joinable Event', max_capacity: 10, event_date: new Date().toISOString(), creator_id: 'host1' },
            error: null
          });
        }
        if (table === 'profiles') {
          return Promise.resolve({ data: { full_name: 'Creator Name' }, error: null });
        }
        if (table === 'participation') {
          return Promise.resolve({ data: null, error: null });
        }
        if (table === 'bookmarks') {
          return Promise.resolve({ data: null, error: null });
        }
        return Promise.resolve({ data: null, error: null });
      });

      builder.maybeSingle = builder.single;

      builder.then = (resolve, reject) => {
          // If it ends without single() but needs a promise resolution (like HomePage eq or order)
          if (table === 'events') {
              resolve({ 
                  data: [{ id: 'e1', title: 'Campus Fest', is_official: true, event_date: new Date().toISOString(), creator_id: 'host1' }], 
                  error: null 
              });
          } else if (table === 'participation') {
              if (builder._options?.count === 'exact') {
                 resolve({ count: 5, error: null });
              } else {
                 resolve({
                     data: [{ event_id: 'e2', events: { id: 'e2', title: 'Joined Event', event_date: new Date().toISOString() } }],
                     error: null
                 });
              }
          } else if (table === 'bookmarks') {
              resolve({ data: [], error: null });
          } else {
              resolve({ data: [], error: null });
          }
      };

      return builder;
    }),
  }
}));

// Setup default Auth Context
beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(AuthContext, 'useAuth').mockReturnValue({
    user: { id: 'test-user-123', user_metadata: { full_name: 'Test Setup User' } }
  });
});

describe('Integration Tests - Data Flows', () => {

  describe('HomePage (Data Fetching Flow)', () => {
    it('fetches events, registrations, and bookmarks correctly', async () => {
      render(<BrowserRouter><HomePage /></BrowserRouter>);

      await waitFor(() => {
        const campusFestElements = screen.getAllByText('Campus Fest');
        expect(campusFestElements.length).toBeGreaterThan(0);
        expect(screen.getByText('Joined Event')).toBeInTheDocument();
        expect(screen.getByText('No bookmarked events yet.')).toBeInTheDocument();
      });
    });
  });

  describe('CreateEventPage (Event Creation Flow)', () => {
    it('validates constraints and successfully inserts event', async () => {
      mockInsert.mockReturnValue({ select: vi.fn().mockReturnValue({ single: vi.fn().mockResolvedValue({ data: { id: 'new-event-1' }, error: null }) }) });

      render(<BrowserRouter><CreateEventPage /></BrowserRouter>);
      
      const titleInput = screen.getByLabelText(/Event Title/i);
      const descInput = screen.getByLabelText(/Description/i);
      const dateInput = screen.getByLabelText(/Date/i);
      const timeInput = screen.getByLabelText(/Time/i);
      const locationInput = screen.getByLabelText(/Location/i);

      fireEvent.change(titleInput, { target: { value: 'New Test Hackathon' } });
      fireEvent.change(descInput, { target: { value: 'Coding all night.' } });
      fireEvent.change(dateInput, { target: { value: '2025-10-10' } });
      fireEvent.change(timeInput, { target: { value: '10:00' } });
      fireEvent.change(locationInput, { target: { value: 'Library' } });

      fireEvent.click(screen.getByRole('button', { name: /Create Event/i }));

      await waitFor(() => {
        expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({
          title: 'New Test Hackathon',
          description: 'Coding all night.',
          location: 'Library',
          creator_id: 'test-user-123'
        }));
      });
    });
  });

  describe('EventDetailPage (Event Joining Flow)', () => {
    it('allows user to join if capacity is not full', async () => {
      mockInsert.mockResolvedValueOnce({ error: null });

      window.alert = vi.fn(); // Suppress alert in tests

      render(<BrowserRouter><EventDetailPage /></BrowserRouter>);

      await waitFor(() => {
        expect(screen.getByText('Joinable Event')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Confirm My Spot/i })).toBeInTheDocument();
      });

      fireEvent.click(screen.getByRole('button', { name: /Confirm My Spot/i }));

      await waitFor(() => {
        expect(mockInsert).toHaveBeenCalledWith({
          event_id: undefined, // mocked useParams will give undefined
          user_id: 'test-user-123'
        });
      });
    });
    
    it('prevents duplicate joins by showing error simulation', async () => {
      mockInsert.mockRejectedValueOnce(new Error('Duplicate key violation'));
      window.alert = vi.fn();
      
      render(<BrowserRouter><EventDetailPage /></BrowserRouter>);
      await waitFor(() => expect(screen.getByText('Spot availability is subject to real-time updates. Join now to secure yours.')).toBeInTheDocument());
      
      fireEvent.click(screen.getByRole('button', { name: /Confirm My Spot/i }));
      
      await waitFor(() => {
        expect(window.alert).toHaveBeenCalledWith(expect.stringContaining('Failed to join:'));
      });
    });
  });

});
