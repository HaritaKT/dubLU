import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../api/supabase';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Calendar, MapPin, Users, MessageSquare, ArrowLeft, Loader } from 'lucide-react';
import { format } from 'date-fns';

export default function EventDetailPage() {
  const { eventId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [participantsCount, setParticipantsCount] = useState(0);
  const [isParticipating, setIsParticipating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchEventDetails();
  }, [eventId]);

  const fetchEventDetails = async () => {
    try {
      // Fetch event
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select(`
          *,
          creator:profiles!events_creator_id_fkey (id, full_name, avatar_url)
        `)
        .eq('id', eventId)
        .single();
      
      if (eventError) throw eventError;
      setEvent(eventData);

      // Fetch participants count
      const { count: partCount, error: countError } = await supabase
        .from('participation')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId);
      
      if (countError) throw countError;
      setParticipantsCount(partCount || 0);

      // Check if current user is participating
      const { data: myPart, error: myPartError } = await supabase
        .from('participation')
        .select('*')
        .eq('event_id', eventId)
        .eq('user_id', user.id)
        .single();
      
      if (myPartError && myPartError.code !== 'PGRST116') {
        throw myPartError; // PGRST116 is "Not Found", which is expected if not participating
      }
      setIsParticipating(!!myPart);

    } catch (err) {
      console.error(err);
      setError('Failed to load event details.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    setActionLoading(true);
    try {
      const { error } = await supabase
        .from('participation')
        .insert({
          event_id: eventId,
          user_id: user.id
        });
      
      if (error) throw error;
      
      setIsParticipating(true);
      setParticipantsCount(prev => prev + 1);
    } catch (err) {
      console.error(err);
      alert('Failed to join event: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="text-center py-20">
        <p className="text-red-400 mb-4">{error || 'Event not found'}</p>
        <Link to="/discover">
          <Button variant="outline">Back to Discover</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto w-full space-y-6 animate-in fade-in duration-300">
      <Link to="/discover" className="inline-flex items-center text-sm font-medium text-gray-400 hover:text-white transition-colors">
        <ArrowLeft className="w-4 h-4 mr-1" /> Back
      </Link>

      <div className="glass-card rounded-3xl overflow-hidden relative">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="p-8 md:p-12">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="space-y-4 flex-1">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-primary-900/40 text-primary-300 border border-primary-800/50">
                {event.category || 'General'}
              </span>
              
              <h1 className="text-3xl md:text-5xl font-bold font-display leading-tight text-white shadow-sm">
                {event.title}
              </h1>
              
              <div className="flex items-center text-gray-400 space-x-2">
                <span>Hosted by</span>
                <span className="font-semibold text-white">
                  {event.creator?.full_name || 'Unknown'}
                </span>
                {event.creator_id === user.id && (
                  <span className="px-2 py-0.5 text-[10px] uppercase font-bold bg-gray-800 text-gray-300 rounded-md">You</span>
                )}
              </div>
            </div>

            {/* Action Card */}
            <div className="glass p-6 rounded-2xl md:w-72 shrink-0 space-y-6 border border-gray-700/50">
              {isParticipating ? (
                <div className="space-y-3">
                  <div className="bg-green-500/10 text-green-400 p-3 rounded-xl border border-green-500/20 text-center text-sm font-medium flex items-center justify-center gap-2">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                    </span>
                    You're going
                  </div>
                  <Button className="w-full" onClick={() => navigate(`/events/${eventId}/chat`)}>
                    <MessageSquare className="w-4 h-4 mr-2" /> Open Event Chat
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <Button className="w-full" size="lg" onClick={handleJoin} isLoading={actionLoading}>
                    Join Event
                  </Button>
                  <p className="text-xs text-center text-gray-500">
                    Join to unlock the community chat
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 pt-8 border-t border-gray-800/50">
            <div className="flex flex-col space-y-2">
              <div className="flex items-center text-gray-400 mb-1">
                <Calendar className="w-5 h-5 mr-3 text-primary-400" />
                <span className="font-medium text-white text-lg">Date & Time</span>
              </div>
              <p className="text-gray-300 ml-8 text-base">
                {format(new Date(event.event_date), 'EEEE, MMMM do, yyyy')}
                <br />
                {format(new Date(event.event_date), 'h:mm a')}
              </p>
            </div>

            <div className="flex flex-col space-y-2">
              <div className="flex items-center text-gray-400 mb-1">
                <MapPin className="w-5 h-5 mr-3 text-pink-400" />
                <span className="font-medium text-white text-lg">Location</span>
              </div>
              <p className="text-gray-300 ml-8 text-base">
                {event.location || 'Announced upon joining'}
              </p>
            </div>

            <div className="flex flex-col space-y-2">
              <div className="flex items-center text-gray-400 mb-1">
                <Users className="w-5 h-5 mr-3 text-blue-400" />
                <span className="font-medium text-white text-lg">Participants</span>
              </div>
              <p className="text-gray-300 ml-8 text-base">
                {participantsCount} {participantsCount === 1 ? 'person' : 'people'} going
              </p>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-gray-800/50">
            <h2 className="text-2xl font-bold text-white mb-4">About this event</h2>
            <div className="prose prose-invert max-w-none text-gray-300 text-lg leading-relaxed whitespace-pre-wrap">
              {event.description}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
