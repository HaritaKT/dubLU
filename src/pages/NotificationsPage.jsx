import React, { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { useAuth } from '../context/AuthContext';
import { Bell, Check, MessageSquare, Info } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { Link } from 'react-router-dom';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
    
    const channel = supabase
      .channel('notifications_changes')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        payload => {
          setNotifications(prev => [payload.new, ...prev]);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  const fetchNotifications = async () => {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setNotifications(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', id);
      
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);
      
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;

  return (
    <div className="max-w-2xl mx-auto w-full space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Notifications</h1>
        {notifications.some(n => !n.is_read) && (
          <button 
            onClick={markAllAsRead}
            className="text-sm font-medium text-primary-400 hover:text-primary-300 transition-colors flex items-center"
          >
            <Check className="w-4 h-4 mr-1" /> Mark all read
          </button>
        )}
      </div>

      <div className="space-y-4">
        {notifications.length === 0 ? (
          <div className="text-center py-16 glass-card rounded-2xl border-dashed border-2 border-gray-700">
            <Bell className="w-12 h-12 mx-auto text-gray-600 mb-4" />
            <h3 className="text-lg font-medium text-white">You're all caught up!</h3>
            <p className="text-gray-400 mt-1">No new notifications</p>
          </div>
        ) : (
          notifications.map(notif => (
            <div 
              key={notif.id} 
              className={`p-4 rounded-xl flex items-start gap-4 transition-all duration-300 ${notif.is_read ? 'bg-gray-900/50 opacity-70' : 'glass-card border-l-4 border-l-primary-500'}`}
              onClick={() => !notif.is_read && markAsRead(notif.id)}
            >
              <div className={`mt-1 p-2 rounded-lg ${notif.type === 'NEW_MESSAGE' ? 'bg-blue-500/20 text-blue-400' : 'bg-primary-500/20 text-primary-400'}`}>
                {notif.type === 'NEW_MESSAGE' ? <MessageSquare className="w-5 h-5" /> : <Info className="w-5 h-5" />}
              </div>
              <div className="flex-1">
                <p className={`text-base ${notif.is_read ? 'text-gray-300' : 'text-white font-medium'}`}>
                  {notif.message}
                </p>
                <div className="flex items-center mt-2 text-xs text-gray-500 gap-3">
                  <span>{formatDistanceToNow(new Date(notif.created_at), { addSuffix: true })}</span>
                  {notif.related_entity_id && (
                    <Link to={notif.type === 'NEW_MESSAGE' ? `/events/${notif.related_entity_id}/chat` : `/events/${notif.related_entity_id}`} className="text-primary-400 hover:underline">
                      View Event
                    </Link>
                  )}
                </div>
              </div>
              {!notif.is_read && (
                <div className="w-2.5 h-2.5 rounded-full bg-primary-500 shrink-0 self-center"></div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
