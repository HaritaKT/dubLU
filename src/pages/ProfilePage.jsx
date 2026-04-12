import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../api/supabase';
import { EventCard } from '../components/EventCard';
import { 
  User, 
  Calendar, 
  Loader2, 
  Bookmark, 
  Trophy, 
  Settings, 
  LogOut, 
  ShieldCheck,
  Zap
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ProfilePage() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [createdEvents, setCreatedEvents] = useState([]);
  const [joinedEvents, setJoinedEvents] = useState([]);
  const [bookmarkedEvents, setBookmarkedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('joined'); // 'joined' | 'hosted' | 'saved'

  useEffect(() => {
    if (user) {
        fetchUserData();
    }
  }, [user]);

  const fetchUserData = async () => {
    try {
      setLoading(true);
      // 1. Fetch created events
      const { data: created } = await supabase
        .from('events')
        .select('*')
        .eq('creator_id', user.id)
        .order('event_date', { ascending: false });
      
      setCreatedEvents(created || []);

      // 2. Fetch joined events
      const { data: participations } = await supabase
        .from('participation')
        .select('events(*)')
        .eq('user_id', user.id);
      
      if (participations) {
        setJoinedEvents(participations.map(p => p.events).filter(Boolean));
      }

      // 3. Fetch bookmarked events
      const { data: bookmarks } = await supabase
        .from('bookmarks')
        .select('events(*)')
        .eq('user_id', user.id);
      
      if (bookmarks) {
        setBookmarkedEvents(bookmarks.map(b => b.events).filter(Boolean));
      }

    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    );
  }

  const isHost = user?.user_metadata?.role === 'host';
  const isOfficial = user?.user_metadata?.host_type === 'official';

  return (
    <div className="max-w-5xl mx-auto w-full pb-20 animate-in fade-in duration-700">
      {/* Profile Header */}
      <div className="glass-card rounded-[3rem] p-8 md:p-12 mb-10 relative overflow-hidden flex flex-col items-center text-center">
        <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-primary-600/20 via-purple-600/10 to-transparent"></div>
        
        <div className="relative group mb-6">
            <div className="w-32 h-32 rounded-[2.5rem] bg-gradient-to-br from-primary-400 to-purple-500 p-1 shadow-2xl transition-transform group-hover:scale-105 duration-500">
                <div className="w-full h-full bg-gray-950 rounded-[2.3rem] overflow-hidden">
                    <img 
                        src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.id}`} 
                        alt="Profile" 
                        className="w-full h-full object-cover" 
                    />
                </div>
            </div>
            <button className="absolute bottom-0 right-0 p-2 bg-gray-900 border border-gray-800 rounded-xl text-primary-400 hover:text-white transition-colors shadow-lg">
                <Settings size={16} />
            </button>
        </div>

        <div className="space-y-2">
            <div className="flex items-center justify-center gap-2">
                <h1 className="text-3xl font-black text-white tracking-tighter">
                   {user?.user_metadata?.full_name || user?.user_metadata?.club_name || 'Campus Resident'}
                </h1>
                {isOfficial && <ShieldCheck size={20} className="text-primary-500" />}
            </div>
            <p className="text-gray-500 font-bold text-sm tracking-widest uppercase flex items-center justify-center gap-2">
                {isHost ? (
                    <span className="flex items-center gap-1.5 px-2.5 py-1 bg-primary-500/10 text-primary-400 border border-primary-500/20 rounded-lg">
                        <Zap size={12} fill="currentColor" /> {isOfficial ? 'Official Host' : 'Host Account'}
                    </span>
                ) : (
                    <span className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-800 text-gray-400 rounded-lg">
                        Student Member
                    </span>
                )}
            </p>
        </div>

        <div className="grid grid-cols-3 gap-8 mt-10 w-full max-w-sm">
            <div className="text-center">
                <p className="text-2xl font-black text-white">{joinedEvents.length}</p>
                <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Joined</p>
            </div>
            <div className="text-center border-x border-gray-800">
                <p className="text-2xl font-black text-white">{createdEvents.length}</p>
                <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Events</p>
            </div>
            <div className="text-center">
                <p className="text-2xl font-black text-white">{bookmarkedEvents.length}</p>
                <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Saved</p>
            </div>
        </div>

        <button 
            onClick={handleSignOut}
            className="mt-10 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-red-500/70 hover:text-red-400 transition-colors"
        >
            <LogOut size={14} /> Sign Out of Account
        </button>
      </div>

      {/* Tabs */}
      <div className="space-y-8">
        <div className="flex gap-4 border-b border-gray-900 pb-2">
            <button 
                onClick={() => setActiveTab('joined')}
                className={`pb-4 px-2 text-sm font-black uppercase tracking-widest transition-all relative ${activeTab === 'joined' ? 'text-primary-400' : 'text-gray-500 hover:text-white'}`}
            >
                <span className="flex items-center gap-2"><Trophy size={16} /> Attending</span>
                {activeTab === 'joined' && <div className="absolute bottom-0 left-0 w-full h-1 bg-primary-500 rounded-full animate-in zoom-in duration-300"></div>}
            </button>
            {isHost && (
                <button 
                    onClick={() => setActiveTab('hosted')}
                    className={`pb-4 px-2 text-sm font-black uppercase tracking-widest transition-all relative ${activeTab === 'hosted' ? 'text-primary-400' : 'text-gray-500 hover:text-white'}`}
                >
                    <span className="flex items-center gap-2"><Calendar size={16} /> Hosted</span>
                    {activeTab === 'hosted' && <div className="absolute bottom-0 left-0 w-full h-1 bg-primary-500 rounded-full animate-in zoom-in duration-300"></div>}
                </button>
            )}
            <button 
                onClick={() => setActiveTab('saved')}
                className={`pb-4 px-2 text-sm font-black uppercase tracking-widest transition-all relative ${activeTab === 'saved' ? 'text-primary-400' : 'text-gray-500 hover:text-white'}`}
            >
                <span className="flex items-center gap-2"><Bookmark size={16} /> Saved</span>
                {activeTab === 'saved' && <div className="absolute bottom-0 left-0 w-full h-1 bg-primary-500 rounded-full animate-in zoom-in duration-300"></div>}
            </button>
        </div>

        {/* Tab Content */}
        <div className="min-h-[400px]">
             {activeTab === 'joined' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
                    {joinedEvents.length > 0 ? joinedEvents.map(e => <EventCard key={e.id} event={e} />) : (
                        <div className="col-span-full py-20 text-center glass-card rounded-[2rem] border-dashed border-2 border-gray-800">
                            <Trophy size={40} className="text-gray-800 mx-auto mb-4" />
                            <p className="text-gray-500 font-bold text-sm">No registered events yet.</p>
                        </div>
                    )}
                </div>
             )}

             {activeTab === 'hosted' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
                    {createdEvents.length > 0 ? createdEvents.map(e => <EventCard key={e.id} event={e} />) : (
                        <div className="col-span-full py-20 text-center glass-card rounded-[2rem] border-dashed border-2 border-gray-800">
                            <Calendar size={40} className="text-gray-800 mx-auto mb-4" />
                            <p className="text-gray-500 font-bold text-sm">No events hosted yet.</p>
                        </div>
                    )}
                </div>
             )}

             {activeTab === 'saved' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in slide-in-from-bottom-4 duration-500">
                    {bookmarkedEvents.length > 0 ? bookmarkedEvents.map(e => <EventCard key={e.id} event={e} />) : (
                        <div className="col-span-full py-20 text-center glass-card rounded-[2rem] border-dashed border-2 border-gray-800">
                            <Bookmark size={40} className="text-gray-800 mx-auto mb-4" />
                            <p className="text-gray-500 font-bold text-sm">No saved events yet.</p>
                        </div>
                    )}
                </div>
             )}
        </div>
      </div>
    </div>
  );
}
