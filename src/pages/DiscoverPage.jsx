import React, { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { EventCard } from '../components/EventCard';
import { Calendar as CalendarIcon, Loader } from 'lucide-react';

export default function DiscoverPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select('*')
        .order('event_date', { ascending: true }); // Future events first if we filtered, but we'll get all for now
        // .gte('event_date', new Date().toISOString()) // Add this to only show upcoming
      
      if (error) throw error;
      setEvents(data);
    } catch (err) {
      setError('Failed to load events. Please try again later.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-primary-400 to-pink-500 inline-block">
            Discover Events
          </h1>
          <p className="text-gray-400 mt-1">Find out what's happening around you.</p>
        </div>
      </div>

      {error ? (
        <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl text-red-400">
          {error}
        </div>
      ) : events.length === 0 ? (
        <div className="text-center py-20 px-4 glass-card rounded-2xl border-dashed border-2 border-gray-700">
          <CalendarIcon className="w-12 h-12 mx-auto text-gray-500 mb-4" />
          <h3 className="text-xl font-medium text-white mb-2">No events found</h3>
          <p className="text-gray-400 max-w-md mx-auto">
            It's quiet on campus right now. Be the first to start a movement by creating a new event!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {events.map(event => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
