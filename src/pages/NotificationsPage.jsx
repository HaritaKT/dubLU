import React, { useEffect, useState } from 'react';
import { supabase } from '../api/supabase';
import { useAuth } from '../context/AuthContext';
import { 
    Bell, 
    CheckCircle2, 
    MessageSquare, 
    UserPlus, 
    AlertCircle, 
    Loader2, 
    Trash2,
    ShieldCheck,
    ChevronRight
} from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';

export default function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) fetchNotifications();
  }, [user]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;

      // Simulated approval notification logic for Official Hosts
      const isOfficialHost = user?.user_metadata?.host_type === 'official';
      const mockNotifications = [];
      
      if (isOfficialHost) {
          mockNotifications.push({
              id: 'system-approve',
              type: 'APPROVAL',
              message: 'Your Official Host request has been approved! Enjoy your green badge.',
              created_at: new Date().toISOString(),
              is_read: false
          });
      }

      setNotifications([...mockNotifications, ...(data || [])]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    if (id.startsWith('system')) return;
    try {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const deleteNotification = async (id) => {
    if (id.startsWith('system')) {
        setNotifications(notifications.filter(n => n.id !== id));
        return;
    }
    try {
      await supabase.from('notifications').delete().eq('id', id);
      setNotifications(notifications.filter(n => n.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'JOIN': return <UserPlus className="text-blue-400" size={18} />;
      case 'MESSAGE':
      case 'NEW_MESSAGE': return <MessageSquare className="text-primary-400" size={18} />;
      case 'APPROVAL': return <ShieldCheck className="text-green-400" size={18} />;
      default: return <Bell className="text-gray-400" size={18} />;
    }
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto w-full pb-20 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-4xl font-black text-white tracking-tighter">Activity</h1>
            <p className="text-gray-500 text-sm font-bold uppercase tracking-widest mt-1">Stay updated with campus life</p>
          </div>
          <div className="bg-gray-900 border border-gray-800 p-3 rounded-2xl text-gray-400">
             <Bell size={24} />
          </div>
      </div>

      <div className="space-y-4">
        {notifications.length > 0 ? (
          notifications.map(notification => (
            <div 
              key={notification.id} 
              className={`group glass-card p-5 rounded-[2rem] border transition-all duration-300 flex gap-4 items-start ${notification.is_read ? 'opacity-60 border-gray-800' : 'border-gray-700 hover:border-primary-500/50 shadow-xl shadow-primary-500/5'}`}
            >
              <div className={`p-3 rounded-2xl flex-shrink-0 ${notification.is_read ? 'bg-gray-800' : 'bg-primary-500/10'}`}>
                {getIcon(notification.type)}
              </div>
              
              <div className="flex-1 space-y-1 py-1">
                <p className={`text-sm font-bold leading-snug ${notification.is_read ? 'text-gray-400' : 'text-white'}`}>
                  {notification.message}
                </p>
                <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                  {format(new Date(notification.created_at), 'MMM d • h:mm a')}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                {!notification.is_read && (
                    <button 
                        onClick={() => markAsRead(notification.id)}
                        className="p-2 rounded-xl bg-gray-900 border border-gray-800 text-gray-400 hover:text-primary-400 hover:border-primary-500/30 transition-all opacity-0 group-hover:opacity-100"
                        title="Mark as Read"
                    >
                        <CheckCircle2 size={16} />
                    </button>
                )}
                <button 
                    onClick={() => deleteNotification(notification.id)}
                    className="p-2 rounded-xl bg-gray-900 border border-gray-800 text-gray-400 hover:text-red-400 hover:border-red-500/30 transition-all opacity-0 group-hover:opacity-100"
                    title="Delete"
                >
                    <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="py-24 text-center glass-card rounded-[3rem] border-dashed border-2 border-gray-800">
            <div className="w-20 h-20 bg-gray-900 rounded-[2.5rem] flex items-center justify-center mx-auto mb-6">
                <Bell size={32} className="text-gray-700" />
            </div>
            <h3 className="text-xl font-black text-white uppercase tracking-tighter">All caught up!</h3>
            <p className="text-gray-500 text-sm max-w-xs mx-auto mt-2 font-medium">When something happens on campus, you'll be the first to know right here.</p>
            <button 
                onClick={() => navigate('/home')}
                className="mt-8 px-8 py-3 bg-gray-900 text-white font-black text-[10px] uppercase tracking-[0.2em] rounded-2xl border border-gray-800 hover:border-primary-500 transition-all"
            >
                Return to Feed
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
