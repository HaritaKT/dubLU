import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Users } from 'lucide-react';
import { format } from 'date-fns';

export function EventCard({ event }) {
  const isPast = new Date(event.event_date) < new Date();

  return (
    <Link to={`/events/${event.id}`} className="block group">
      <div className={`glass-card p-6 rounded-2xl transition-all duration-300 relative overflow-hidden h-full flex flex-col justify-between
        ${isPast ? 'opacity-60 grayscale-[0.5] hover:grayscale-0' : 'hover:border-primary-500/50 hover:shadow-primary-500/10 hover:-translate-y-1'}
      `}>
        {/* Glow effect on hover */}
        <div className="absolute -inset-0.5 bg-gradient-to-r from-primary-500 to-primary-600 opacity-0 group-hover:opacity-20 blur transition duration-500 -z-10 rounded-2xl"></div>

        <div className="space-y-4">
          <div className="flex justify-between items-start">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-800 text-gray-300 border border-gray-700">
              {event.category || 'General'}
            </span>
            {isPast && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-900/30 text-red-400 border border-red-800/50">
                Past
              </span>
            )}
          </div>
          
          <div>
            <h3 className="text-xl font-bold text-white mb-2 group-hover:text-primary-400 transition-colors line-clamp-1">
              {event.title}
            </h3>
            <p className="text-sm text-gray-400 line-clamp-2 min-h-[2.5rem]">
              {event.description}
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-gray-800 space-y-2">
          <div className="flex items-center text-sm text-gray-400">
            <Calendar className="w-4 h-4 mr-2 text-primary-400" />
            {format(new Date(event.event_date), 'MMM d, yyyy • h:mm a')}
          </div>
          <div className="flex justify-between items-center text-sm text-gray-400">
            <div className="flex items-center truncate">
              <MapPin className="w-4 h-4 mr-2 text-pink-400 shrink-0" />
              <span className="truncate">{event.location || 'TBA'}</span>
            </div>
            {/* If we had participants count we could display it here */}
          </div>
        </div>
      </div>
    </Link>
  );
}
