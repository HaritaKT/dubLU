import React, { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { EventCard } from '../components/EventCard';
import { 
  Search, 
  Filter, 
  X,
  Loader2,
  Calendar,
  CheckCircle2
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

const EVENT_TYPES = ['Tech', 'Cultural', 'Sports', 'Workshop', 'Casual', 'Academic'];

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialFilter = searchParams.get('filter');

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [showOfficialOnly, setShowOfficialOnly] = useState(initialFilter === 'official');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(() => {
      if (mounted && loading) {
        setLoading(false);
      }
    }, 3000);

    fetchFilteredEvents();

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [selectedTags, showOfficialOnly, initialFilter]);

  const fetchFilteredEvents = async () => {
    try {
      setLoading(true);
      let query = supabase.from('events').select('*');

      if (showOfficialOnly) {
        query = query.eq('is_official', true);
      }

      if (selectedTags.length > 0) {
        query = query.contains('tags', selectedTags);
      }

      const { data, error } = await query.order('event_date', { ascending: true });
      if (error) throw error;

      setEvents(data || []);
    } catch (err) {
      console.error('Error fetching filtered events:', err);
    } finally {
      setLoading(false);
    }
  };

  const toggleTag = (tag) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const filteredBySearch = (events || []).filter(event =>
    event.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col gap-6">
        <h1 className="text-3xl font-black text-white tracking-tighter">
          Explore <span className="text-primary-400">Events</span>
        </h1>

        {/* Search Bar & Filter Toggle */}
        <div className="flex gap-2">
          <div className="flex-1 relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-primary-400 transition-colors" size={20} />
            <input 
              type="text"
              placeholder="Search by event name or description..."
              className="w-full bg-gray-900 border border-gray-800 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-primary-500 transition-all font-medium text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`p-4 rounded-2xl border transition-all ${showFilters || selectedTags.length > 0 ? 'bg-primary-500 border-primary-500 text-white' : 'bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-700'}`}
          >
            <Filter size={20} />
          </button>
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => setShowOfficialOnly(!showOfficialOnly)}
            className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all border ${showOfficialOnly ? 'bg-green-500/20 border-green-500 text-green-400' : 'bg-gray-900 border-gray-800 text-gray-400'}`}
          >
            <CheckCircle2 size={14} /> Official Only
          </button>
          {selectedTags.map(tag => (
            <button 
              key={tag}
              onClick={() => toggleTag(tag)}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-primary-500 text-white text-xs font-bold border border-primary-500 transition-all"
            >
              {tag} <X size={12} />
            </button>
          ))}
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="p-6 glass-card rounded-3xl space-y-4 animate-in slide-in-from-top-4 duration-300">
             <h3 className="text-sm font-bold text-gray-200 uppercase tracking-widest">Event Categories</h3>
             <div className="flex flex-wrap gap-2">
                {EVENT_TYPES.map(tag => (
                  <button 
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${selectedTags.includes(tag) ? 'bg-primary-500 border-primary-500 text-white' : 'bg-gray-800 border-gray-700 text-gray-400 hover:text-gray-200'}`}
                  >
                    {tag}
                  </button>
                ))}
             </div>
          </div>
        )}
      </div>

      {/* Results */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="animate-spin text-primary-500 w-10 h-10" />
        </div>
      ) : filteredBySearch.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredBySearch.map(event => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center glass-card rounded-3xl border-dashed border-2 border-gray-800">
           <Calendar size={48} className="mx-auto text-gray-700 mb-4" />
           <h3 className="text-xl font-bold text-white mb-2">No matching events</h3>
           <p className="text-gray-500 max-w-sm mx-auto text-sm">We couldn't find any events matching your current filters or search query.</p>
           <button 
            onClick={() => {
              setSearchQuery('');
              setSelectedTags([]);
              setShowOfficialOnly(false);
            }}
            className="mt-6 text-primary-400 text-sm font-black uppercase tracking-widest hover:text-primary-300"
           >
             Clear All Filters
           </button>
        </div>
      )}
    </div>
  );
}
