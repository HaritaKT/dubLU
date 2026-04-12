import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Tag, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';

export function EventCard({ event }) {
  const isPast = new Date(event.event_date) < new Date();
  
  // Render tags
  const renderTags = () => {
    if (!event.tags || event.tags.length === 0) return null;
    return (
      <div className="flex flex-wrap gap-1.5 mt-3">
        {event.tags.slice(0, 2).map((tag, idx) => (
          <span key={idx} className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-800 text-gray-400 border border-gray-700">
            {tag}
          </span>
        ))}
        {event.tags.length > 2 && (
          <span className="text-[10px] text-gray-500 font-bold flex items-center">
            +{event.tags.length - 2}
          </span>
        )}
      </div>
    );
  };

  return (
    <Link to={`/events/${event.id}`} className="block group h-full">
      <div className={`glass-card rounded-3xl overflow-hidden transition-all duration-500 hover:shadow-2xl hover:shadow-primary-500/10 hover:-translate-y-1 h-full flex flex-col group-hover:border-primary-500/30 ${isPast ? 'opacity-70' : ''}`}>
        
        {/* Poster Image Section */}
        <div className="relative h-48 overflow-hidden">
          {event.poster_url ? (
            <img 
              src={event.poster_url} 
              alt={event.title} 
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center relative overflow-hidden">
               <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-from)_0%,_transparent_70%)] from-primary-500"></div>
               <Tag className="w-12 h-12 text-gray-700 relative z-10" />
            </div>
          )}
          
          {/* Badge & Category */}
          <div className="absolute top-3 left-3 flex items-center gap-2">
            <span className="px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-[10px] font-bold text-white border border-white/10 uppercase tracking-widest">
              {event.category || 'Event'}
            </span>
            {event.is_official && (
              <div className="flex items-center gap-1.5 px-2.5 py-1 bg-green-500/20 backdrop-blur-md border border-green-500/30 rounded-full">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                <span className="text-[10px] font-black text-green-400 uppercase tracking-tighter">Official</span>
              </div>
            )}
          </div>

          {/* Past/Capacity Overlay */}
          {isPast && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center backdrop-blur-[2px]">
               <span className="px-4 py-1.5 bg-red-500/90 text-white rounded-full text-xs font-black uppercase tracking-widest rotate-[-5deg] shadow-lg">Ended</span>
            </div>
          )}
        </div>

        {/* Content Section */}
        <div className="p-5 flex-1 flex flex-col">
          <div className="flex-1">
            <h3 data-testid={`event-title-${event.id}`} className="text-lg font-bold text-white group-hover:text-primary-400 transition-colors line-clamp-1 mb-1 leading-tight">
              {event.title}
            </h3>
            <p className="text-xs text-gray-400 line-clamp-2 min-h-[2rem]">
              {event.description}
            </p>
            {renderTags()}
          </div>

          <div className="mt-5 pt-4 border-t border-gray-800/80 space-y-2.5">
            <div className="flex items-center text-[11px] font-medium text-gray-400">
              <Calendar className="w-3.5 h-3.5 mr-2 text-primary-500" />
              {format(new Date(event.event_date), 'MMM d, yyyy • h:mm a')}
            </div>
            <div className="flex items-center text-[11px] font-medium text-gray-400">
              <MapPin className="w-3.5 h-3.5 mr-2 text-primary-500" />
              <span className="truncate">{event.location || 'College Campus'}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
