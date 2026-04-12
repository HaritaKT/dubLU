/**
 * @vitest-environment jsdom
 */
import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import { EventCard } from '../components/EventCard';

describe('EventCard Unit Tests', () => {
  const getMockEvent = (overrides = {}) => ({
    id: 'e123',
    title: 'DubLU Tech Summit',
    description: 'Annual tech symposium.',
    event_date: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
    tags: ['Tech', 'Networking'],
    location: 'Main Auditorium',
    category: 'Conference',
    is_official: false,
    poster_url: null,
    ...overrides
  });

  const renderCard = (event) => {
    return render(
      <BrowserRouter>
        <EventCard event={event} />
      </BrowserRouter>
    );
  };

  it('renders active event correctly without tags overflow', () => {
    renderCard(getMockEvent());
    
    expect(screen.getByText('DubLU Tech Summit')).toBeInTheDocument();
    expect(screen.getByText('Annual tech symposium.')).toBeInTheDocument();
    expect(screen.getByText('Tech')).toBeInTheDocument();
    expect(screen.getByText('Networking')).toBeInTheDocument();
    expect(screen.getByText('Conference')).toBeInTheDocument();
    expect(screen.queryByText('Ended')).not.toBeInTheDocument();
  });

  it('renders official badge when is_official is true', () => {
    renderCard(getMockEvent({ is_official: true }));
    expect(screen.getByText('Official')).toBeInTheDocument();
  });

  it('limits tags display and shows +N for excess tags', () => {
    renderCard(getMockEvent({ tags: ['A', 'B', 'C', 'D'] }));
    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.queryByText('C')).not.toBeInTheDocument();
    expect(screen.getByText('+2')).toBeInTheDocument(); // 4 tags total - 2 displayed
  });

  it('displays Ended overlay for past events', () => {
    const pastEvent = getMockEvent({
      event_date: new Date(Date.now() - 86400000).toISOString(), // Yesterday
    });
    
    renderCard(pastEvent);
    expect(screen.getByText('Ended')).toBeInTheDocument();
  });
});
