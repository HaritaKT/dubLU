import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { Compass, Users, MessageSquare, Zap } from 'lucide-react';

export default function LandingPage() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to="/discover" />;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)] text-center relative pointer-events-auto">
      {/* Background decoration */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary-600/10 rounded-full blur-[120px] pointer-events-none -z-10"></div>
      
      <div className="max-w-3xl px-4 space-y-8">
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight">
          Your Campus.<br />
          <span className="text-gradient">Real-Time Connection.</span>
        </h1>
        
        <p className="text-lg md:text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
          Discover events, join temporary commmunities, and chat instantly with people around you. dubLU is the operating system for student life.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
          <Link to="/auth">
            <Button size="lg" className="w-full sm:w-auto px-8 text-lg font-semibold rounded-xl">
              Get Started
            </Button>
          </Link>
          <Link to="/auth">
            <Button variant="outline" size="lg" className="w-full sm:w-auto px-8 text-lg font-semibold rounded-xl">
              View Events
            </Button>
          </Link>
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-16 mt-8 border-t border-gray-800">
          <div className="p-6 glass-card rounded-2xl flex flex-col items-center text-center space-y-4 hover:-translate-y-1 transition-transform">
            <div className="w-12 h-12 bg-primary-500/20 text-primary-400 rounded-xl flex items-center justify-center">
              <Compass size={24} />
            </div>
            <h3 className="text-xl font-bold text-white">Discover</h3>
            <p className="text-gray-400 text-sm">Find out what's happening on campus right now in real-time.</p>
          </div>

          <div className="p-6 glass-card rounded-2xl flex flex-col items-center text-center space-y-4 hover:-translate-y-1 transition-transform">
            <div className="w-12 h-12 bg-pink-500/20 text-pink-400 rounded-xl flex items-center justify-center">
              <Users size={24} />
            </div>
            <h3 className="text-xl font-bold text-white">Participate</h3>
            <p className="text-gray-400 text-sm">Join events that turn into instant pop-up communities.</p>
          </div>

          <div className="p-6 glass-card rounded-2xl flex flex-col items-center text-center space-y-4 hover:-translate-y-1 transition-transform">
            <div className="w-12 h-12 bg-blue-500/20 text-blue-400 rounded-xl flex items-center justify-center">
              <MessageSquare size={24} />
            </div>
            <h3 className="text-xl font-bold text-white">Chat</h3>
            <p className="text-gray-400 text-sm">Connect instantly with other attendees via live chat.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
