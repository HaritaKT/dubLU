import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../api/supabase';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { 
    Calendar, 
    MapPin, 
    Users, 
    MessageSquare, 
    ChevronLeft, 
    Loader2, 
    Bookmark, 
    Share2, 
    ShieldCheck, 
    Clock, 
    Map as MapIcon,
    AlertTriangle,
    CheckCircle2
} from 'lucide-react';
import { format } from 'date-fns';

export default function EventDetailPage() {
  const { eventId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [participantsCount, setParticipantsCount] = useState(0);
  const [isParticipating, setIsParticipating] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchEventDetails();
  }, [eventId]);

  const fetchEventDetails = async () => {
    try {
      setLoading(true);
      // Fetch event (plain select, no risky FK join)
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('*')
        .eq('id', eventId)
        .maybeSingle();
      
      if (eventError) throw eventError;

      // Fetch creator profile separately
      if (eventData?.creator_id) {
        const { data: creatorData } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url, approval_status')
          .eq('id', eventData.creator_id)
          .maybeSingle();
        eventData.creator = creatorData || null;
      }

      setEvent(eventData);

      // Fetch participants count
      const { count: partCount, error: countError } = await supabase
        .from('participation')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId);
      
      if (!countError) setParticipantsCount(partCount || 0);

      if (user) {
        // Check if current user is participating
        const { data: myPart } = await supabase
          .from('participation')
          .select('*')
          .eq('event_id', eventId)
          .eq('user_id', user.id)
          .maybeSingle();
        
        setIsParticipating(!!myPart);

        // Check bookmark status
        const { data: myBookmark } = await supabase
          .from('bookmarks')
          .select('*')
          .eq('event_id', eventId)
          .eq('user_id', user.id)
          .maybeSingle();
        
        setIsBookmarked(!!myBookmark);
      }

    } catch (err) {
      console.error(err);
      setError('Failed to load event details.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!user) return navigate('/auth');
    if (event.max_capacity && participantsCount >= event.max_capacity) {
        alert("This event is at full capacity!");
        return;
    }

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
      alert('Failed to join: ' + err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBookmark = async () => {
    if (!user) return navigate('/auth');
    try {
      if (isBookmarked) {
        await supabase
          .from('bookmarks')
          .delete()
          .eq('event_id', eventId)
          .eq('user_id', user.id);
        setIsBookmarked(false);
      } else {
        await supabase
          .from('bookmarks')
          .insert({
            event_id: eventId,
            user_id: user.id
          });
        setIsBookmarked(true);
      }
    } catch (err) {
        console.error(err);
    }
  };

  const shareEvent = () => {
    if (navigator.share) {
        navigator.share({
            title: event.title,
            text: event.description,
            url: window.location.href,
        }).catch(console.error);
    } else {
        alert("Event link copied to clipboard!");
        navigator.clipboard.writeText(window.location.href);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="text-center py-20 animate-in fade-in duration-500">
        <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <p className="text-red-400 mb-6 font-bold">{error || 'Event not found'}</p>
        <Link to="/home">
          <Button variant="outline">Back to Home</Button>
        </Link>
      </div>
    );
  }

  const isFull = event.max_capacity && participantsCount >= event.max_capacity;

  return (
    <div className="max-w-5xl mx-auto w-full pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <button onClick={() => navigate(-1)} className="mb-6 flex items-center gap-2 text-gray-400 hover:text-white transition-colors font-bold text-xs uppercase tracking-widest">
        <ChevronLeft size={16} /> Back
      </button>

      {/* Main Header Card */}
      <div className="glass-card rounded-[2.5rem] overflow-hidden relative shadow-2xl">
        {/* Poster Image */}
        <div className="relative h-[300px] md:h-[450px]">
            {event.poster_url ? (
                <img src={event.poster_url} alt={event.title} className="w-full h-full object-cover" />
            ) : (
                <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-950 flex items-center justify-center">
                    <img src={`https://source.unsplash.com/featured/?${event.category}`} className="w-full h-full object-cover opacity-60" fill="true" alt="temp" />
                </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-950/40 to-transparent"></div>
            
            {/* Quick Actions Overlay */}
            <div className="absolute top-6 right-6 flex gap-3">
                <button 
                    onClick={handleBookmark}
                    className={`p-3 rounded-2xl backdrop-blur-xl border transition-all ${isBookmarked ? 'bg-pink-500 border-pink-500 text-white shadow-lg shadow-pink-500/20' : 'bg-black/30 border-white/10 text-white hover:bg-black/50'}`}
                >
                    <Bookmark size={20} fill={isBookmarked ? "currentColor" : "none"} />
                </button>
                <button 
                   onClick={shareEvent}
                    className="p-3 rounded-2xl backdrop-blur-xl bg-black/30 border border-white/10 text-white hover:bg-black/50 transition-all font-bold text-xs flex items-center gap-2"
                >
                    <Share2 size={20} />
                </button>
            </div>

            {/* Title Overlay */}
            <div className="absolute bottom-10 left-6 md:left-12 right-6 md:right-12 space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="px-4 py-1.5 bg-primary-500 text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg shadow-primary-500/20">
                        {event.category || 'General'}
                    </span>
                    {event.is_official && (
                        <div className="flex items-center gap-2 px-3 py-1 bg-green-500/20 border border-green-500/40 rounded-full">
                            <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
                            <span className="text-[10px] font-black text-green-400 uppercase tracking-tighter">Official Verified</span>
                        </div>
                    )}
                </div>
                <h1 className="text-4xl md:text-6xl font-black text-white leading-none tracking-tighter drop-shadow-2xl">
                    {event.title}
                </h1>
            </div>
        </div>

        <div className="p-8 md:p-12">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
                {/* Left Column: Info & Description */}
                <div className="lg:col-span-2 space-y-10">
                    {/* Logistical Info Pills */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex items-center gap-4 p-5 bg-gray-900/50 rounded-3xl border border-gray-800">
                             <div className="bg-primary-500/10 p-3 rounded-2xl text-primary-400">
                                <Calendar size={20} />
                             </div>
                             <div>
                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Date</p>
                                <p className="text-sm font-bold text-white">{format(new Date(event.event_date), 'EEEE, MMM do, yyyy')}</p>
                             </div>
                        </div>
                        <div className="flex items-center gap-4 p-5 bg-gray-900/50 rounded-3xl border border-gray-800">
                             <div className="bg-purple-500/10 p-3 rounded-2xl text-purple-400">
                                <Clock size={20} />
                             </div>
                             <div>
                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Time</p>
                                <p className="text-sm font-bold text-white">{format(new Date(event.event_date), 'h:mm a')}</p>
                             </div>
                        </div>
                        <div className="flex items-center gap-4 p-5 bg-gray-900/50 rounded-3xl border border-gray-800">
                             <div className="bg-pink-500/10 p-3 rounded-2xl text-pink-400">
                                <MapPin size={20} />
                             </div>
                             <div className="flex-1">
                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Venue</p>
                                <p className="text-sm font-bold text-white truncate">{event.location || 'College Campus'}</p>
                             </div>
                        </div>
                        <div className="flex items-center gap-4 p-5 bg-gray-900/50 rounded-3xl border border-gray-800">
                             <div className="bg-orange-500/10 p-3 rounded-2xl text-orange-400">
                                <Users size={20} />
                             </div>
                             <div>
                                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Capacity</p>
                                <p className="text-sm font-bold text-white">{participantsCount} / {event.max_capacity || '∞'} joined</p>
                             </div>
                        </div>
                    </div>

                    {/* About Section */}
                    <div>
                        <h3 className="text-xl font-black text-white uppercase tracking-tighter mb-4">About this Event</h3>
                        <div className="prose prose-invert max-w-none text-gray-400 text-base leading-relaxed whitespace-pre-wrap">
                            {event.description}
                        </div>
                    </div>

                    {/* Tags */}
                    {event.tags && event.tags.length > 0 && (
                        <div>
                            <h3 className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Event Tags</h3>
                            <div className="flex flex-wrap gap-2">
                                {event.tags.map(tag => (
                                    <span key={tag} className="px-3 py-1.5 bg-gray-800 text-gray-300 text-[11px] font-bold rounded-xl border border-gray-700"># {tag}</span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Map Placeholder */}
                    <div className="space-y-4">
                        <h3 className="text-xl font-black text-white uppercase tracking-tighter flex items-center gap-2">
                             <MapIcon size={20} className="text-primary-400" /> Location Map
                        </h3>
                        <div className="w-full h-48 bg-gray-900 rounded-[2rem] border border-gray-800 overflow-hidden relative group">
                             <img src="https://source.unsplash.com/featured/?map,city" className="w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform duration-[3s]" alt="map" />
                             <div className="absolute inset-0 flex items-center justify-center">
                                <div className="bg-gray-950/80 backdrop-blur-md p-4 rounded-3xl border border-white/5 flex flex-col items-center">
                                     <MapPin className="text-primary-500 animate-bounce mb-2" />
                                     <span className="text-xs font-bold text-white uppercase tracking-widest">{event.location || 'Bengaluru campus'}</span>
                                </div>
                             </div>
                        </div>
                    </div>
                </div>

                {/* Right Column: CTA & Host Info */}
                <div className="space-y-6">
                    {/* Action Panel */}
                    <div className="p-8 rounded-[2rem] bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-800 shadow-xl space-y-6 sticky top-24">
                        <div className="space-y-2">
                            <h4 className="text-sm font-black text-white uppercase tracking-widest">Event Status</h4>
                            {isParticipating ? (
                                <div className="flex items-center gap-3 text-green-400 font-bold text-sm bg-green-500/10 p-4 rounded-2xl border border-green-500/20">
                                   <CheckCircle2 size={18} /> You are registered!
                                </div>
                            ) : isFull ? (
                                <div className="flex items-center gap-3 text-orange-400 font-bold text-sm bg-orange-500/10 p-4 rounded-2xl border border-orange-500/20">
                                   <AlertTriangle size={18} /> Registration Closed (Full)
                                </div>
                            ) : (
                                <div className="text-xs text-gray-500 font-medium">Spot availability is subject to real-time updates. Join now to secure yours.</div>
                            )}
                        </div>

                        {isParticipating ? (
                            <Button className="w-full py-6 font-black uppercase tracking-widest text-sm shadow-xl shadow-primary-500/20" onClick={() => navigate(`/events/${eventId}/chat`)}>
                                <MessageSquare className="w-5 h-5 mr-3" /> Live Community Chat
                            </Button>
                        ) : (
                            <Button 
                                className="w-full py-6 font-black uppercase tracking-widest text-sm shadow-xl shadow-primary-500/20" 
                                onClick={handleJoin} 
                                isLoading={actionLoading}
                                disabled={isFull}
                            >
                                {isFull ? 'Solder Out' : 'Confirm My Spot'}
                            </Button>
                        )}

                        <hr className="border-gray-800" />

                        {/* Host Small Card */}
                        <div className="space-y-4">
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Hosted By</p>
                            <Link to={`/profile/${event.creator_id}`} className="flex items-center gap-3 group">
                                <div className="w-12 h-12 rounded-2xl bg-gray-800 border border-gray-700 overflow-hidden group-hover:border-primary-500 transition-colors">
                                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${event.creator_id}`} alt="host" />
                                </div>
                                <div className="flex-1 overflow-hidden">
                                    <div className="flex items-center gap-1.5">
                                        <p className="text-sm font-bold text-white truncate group-hover:text-primary-400 transition-colors">{event.creator?.full_name}</p>
                                        {event.is_official && <ShieldCheck size={14} className="text-primary-500 shrink-0" />}
                                    </div>
                                    <p className="text-[10px] text-gray-500 font-bold uppercase truncate">{event.is_official ? 'Verified Organization' : 'Student Host'}</p>
                                </div>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
}
