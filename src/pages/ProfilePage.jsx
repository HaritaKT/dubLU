import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../api/supabase';
import { EventCard } from '../components/EventCard';
import { User, Calendar, Loader } from 'lucide-react';

export default function ProfilePage() {
  const { user, profile } = useAuth();
  const [createdEvents, setCreatedEvents] = useState([]);
  const [joinedEvents, setJoinedEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      // Fetch created events
      const { data: created } = await supabase
        .from('events')
        .select('*')
        .eq('creator_id', user.id)
        .order('event_date', { ascending: false });
      
      setCreatedEvents(created || []);

      // Fetch joined events
      const { data: participations } = await supabase
        .from('participation')
        .select('events(*)')
        .eq('user_id', user.id);
      
      if (participations) {
        // Filter out events where the user is the creator (to avoid duplication in UI, optional)
        const joined = participations
          .map(p => p.events)
          .filter(e => e.creator_id !== user.id)
          .sort((a, b) => new Date(b.event_date) - new Date(a.event_date));
        setJoinedEvents(joined);
      }

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading Profile...</div>;

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      <div className="glass-card rounded-3xl p-8 relative overflow-hidden flex flex-col md:flex-row items-center md:items-start gap-8">
        <div className="absolute inset-0 bg-gradient-to-r from-primary-900/20 to-transparent -z-10"></div>
        
        <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary-400 to-pink-500 p-1 flex-shrink-0">
          <div className="w-full h-full bg-gray-900 rounded-full flex items-center justify-center overflow-hidden">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <User className="w-12 h-12 text-gray-400" />
            )}
          </div>
        </div>

        <div className="flex-1 text-center md:text-left">
          <h1 className="text-3xl font-bold text-white mb-2">{profile?.full_name || 'Campus Resident'}</h1>
          <p className="text-gray-400 font-mono text-sm">{user.email}</p>
          
          <div className="flex items-center justify-center md:justify-start gap-6 mt-6">
            <div className="text-center md:text-left">
              <span className="block text-2xl font-bold text-white">{createdEvents.length}</span>
              <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Hosted</span>
            </div>
            <div className="text-center md:text-left">
              <span className="block text-2xl font-bold text-white">{joinedEvents.length}</span>
              <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Joined</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="flex items-center gap-2 mb-4 border-b border-gray-800 pb-2">
          <Calendar className="text-primary-400 w-5 h-5" />
          <h2 className="text-xl font-bold text-white">Events You Host</h2>
        </div>
        
        {createdEvents.length === 0 ? (
          <p className="text-gray-500 italic">You haven't hosted any events yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {createdEvents.map(event => <EventCard key={event.id} event={event} />)}
          </div>
        )}
      </div>

      <div className="space-y-6">
        <div className="flex items-center gap-2 mb-4 border-b border-gray-800 pb-2">
          <Calendar className="text-pink-400 w-5 h-5" />
          <h2 className="text-xl font-bold text-white">Events You Joined</h2>
        </div>
        
        {joinedEvents.length === 0 ? (
          <p className="text-gray-500 italic">You haven't joined any events yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {joinedEvents.map(event => <EventCard key={event.id} event={event} />)}
          </div>
        )}
      </div>
    </div>
  );
}
