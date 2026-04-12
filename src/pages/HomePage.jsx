import React, { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { useAuth } from '../context/AuthContext';
import { EventCard } from '../components/EventCard';
import { 
  Search, 
  Flame, 
  Calendar, 
  Bookmark, 
  ChevronRight, 
  Loader2,
  Trophy
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function HomePage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [registeredEvents, setRegisteredEvents] = useState([]);
  const [bookmarkedEvents, setBookmarkedEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(() => {
        if (mounted && loading) {
            setLoading(false);
        }
    }, 3000);

    fetchHomeData();

    return () => {
        mounted = false;
        clearTimeout(timer);
    };
  }, [user]);

  const fetchHomeData = async () => {
    try {
      setLoading(true);
      // ... existing logic ...
      // 1. Fetch all upcoming events for Featured/Upcoming sections
      const { data: allEvents, error: eventsError } = await supabase
        .from('events')
        .select('*')
        .order('event_date', { ascending: true });
      
      if (eventsError) throw eventsError;
      setEvents(allEvents || []);

      if (user) {
        // 2. Fetch events the user is participating in
        const { data: participation, error: partError } = await supabase
          .from('participation')
          .select('event_id, events(*)')
          .eq('user_id', user.id);
        
        if (!partError && participation) {
          setRegisteredEvents(participation.map(p => p.events).filter(Boolean));
        }

        // 3. Fetch bookmarked events
        const { data: bookmarks, error: bookError } = await supabase
          .from('bookmarks')
          .select('event_id, events(*)')
          .eq('user_id', user.id);
        
        if (!bookError && bookmarks) {
          setBookmarkedEvents(bookmarks.map(b => b.events).filter(Boolean));
        }
      }
    } catch (err) {
      console.error('Error fetching home data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  const featuredEvents = events.filter(e => e.is_official).slice(0, 3);
  const upcomingEvents = events.slice(0, 6);

  return (
    <div className="space-y-10 pb-20 animate-in fade-in duration-700">
      {/* Header & Search Bar */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-white tracking-tighter">
              Hey, <span className="text-primary-400">{user?.user_metadata?.full_name?.split(' ')[0] || 'User'}</span>!
            </h1>
            <p className="text-gray-400 text-sm mt-1 font-medium">Ready to explore what's happening on campus?</p>
          </div>
          <Link to="/profile" className="w-10 h-10 rounded-full bg-gray-800 border border-gray-700 overflow-hidden shadow-lg">
             <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id}`} alt="avatar" />
          </Link>
        </div>

        <Link to="/search" className="flex items-center gap-3 bg-gray-900/50 border border-gray-800 p-4 rounded-2xl text-gray-400 hover:border-primary-500/50 hover:bg-gray-900 transition-all shadow-xl group">
          <Search size={20} className="group-hover:text-primary-400 transition-colors" />
          <span className="text-sm font-medium">Search for cultural, tech or casual events...</span>
        </Link>
      </div>

      {/* Featured Section (Carousel-like) */}
      {featuredEvents.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xl font-black text-white flex items-center gap-2">
              <Flame size={20} className="text-orange-500" />
              Featured Highlights
            </h2>
            <Link to="/search?filter=official" className="text-primary-500 text-xs font-bold uppercase tracking-widest hover:text-primary-400 flex items-center gap-1">
               See All <ChevronRight size={14} />
            </Link>
          </div>
          <div className="flex overflow-x-auto gap-4 snap-x hide-scrollbar">
            {featuredEvents.map(event => (
              <div key={event.id} className="min-w-[85%] sm:min-w-[400px] snap-center">
                <EventCard event={event} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <Calendar size={20} className="text-primary-500" />
            Upcoming Events
          </h2>
          <Link to="/search" className="text-gray-400 text-xs font-bold uppercase tracking-widest flex items-center gap-1">
             Discover More <ChevronRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {upcomingEvents.map(event => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </section>

      {/* Personal Sections (Horizontal Scroll) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Registered Events */}
        <section className="space-y-4">
          <h2 className="text-xl font-black text-white flex items-center gap-2 px-1">
            <Trophy size={20} className="text-yellow-500" />
            My Registrations
          </h2>
          {registeredEvents.length > 0 ? (
            <div className="flex overflow-x-auto gap-4 pb-4 hide-scrollbar">
              {registeredEvents.map(event => (
                <div key={event.id} className="min-w-[280px]">
                  <EventCard event={event} />
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-3xl border border-gray-800 border-dashed text-center">
              <p className="text-gray-500 text-sm font-medium">You haven't joined any events yet.</p>
            </div>
          )}
        </section>

        {/* Bookmarked Events */}
        <section className="space-y-4">
          <h2 className="text-xl font-black text-white flex items-center gap-2 px-1">
            <Bookmark size={20} className="text-pink-500" />
            Saved for Later
          </h2>
          {bookmarkedEvents.length > 0 ? (
            <div className="flex overflow-x-auto gap-4 pb-4 hide-scrollbar">
              {bookmarkedEvents.map(event => (
                <div key={event.id} className="min-w-[280px]">
                  <EventCard event={event} />
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 rounded-3xl border border-gray-800 border-dashed text-center">
              <p className="text-gray-500 text-sm font-medium">No bookmarked events yet.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
