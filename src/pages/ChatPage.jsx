import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../api/supabase';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Send, Users, ShieldCheck, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function ChatPage() {
  const { eventId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    fetchInitialData();

    const channel = supabase
      .channel(`room:${eventId}`)
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `event_id=eq.${eventId}` },
        async payload => {
          const newMsg = payload.new;
          const { data: profileData } = await supabase.from('profiles').select('full_name, avatar_url').eq('id', newMsg.user_id).single();
          setMessages(prev => [...prev, { ...newMsg, profiles: profileData }]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [eventId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const fetchInitialData = async () => {
    if (!user) return;
    try {
      const { data: myPart, error: partError } = await supabase
        .from('participation')
        .select('*')
        .eq('event_id', eventId)
        .eq('user_id', user.id)
        .single();

      if (partError || !myPart) {
        navigate(`/events/${eventId}`);
        return;
      }

      const { data: eventData } = await supabase.from('events').select('title, is_official').eq('id', eventId).single();
      setEvent(eventData);

      const { data: msgData, error: msgError } = await supabase
        .from('messages')
        .select(`
          *,
          profiles(full_name, avatar_url)
        `)
        .eq('event_id', eventId)
        .order('created_at', { ascending: true });
      
      if (msgError) throw msgError;
      setMessages(msgData || []);

    } catch (err) {
      console.error("Error loading chat:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || sending) return;
    
    setSending(true);
    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          event_id: eventId,
          user_id: user.id,
          content: newMessage.trim()
        });
      
      if (error) throw error;
      setNewMessage('');
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  if (loading) return (
    <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
    </div>
  );

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] glass-card rounded-[2.5rem] overflow-hidden border border-gray-800 animate-in fade-in duration-700 shadow-2xl">
      {/* Header */}
      <div className="flex-none p-5 pb-8 border-b border-gray-800 bg-gray-900/60 backdrop-blur-xl flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to={`/events/${eventId}`} className="p-2 rounded-xl bg-gray-800 text-gray-400 hover:text-white transition-all">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
                <h2 className="font-black text-white text-xl tracking-tighter leading-none">
                    {event?.title}
                </h2>
                {event?.is_official && <ShieldCheck size={16} className="text-primary-500" />}
            </div>
            <p className="text-[10px] text-gray-500 font-black uppercase tracking-[0.2em] flex items-center mt-1">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-2 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.5)]"></span>
              Live Community
            </p>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 hide-scrollbar">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-600 gap-4">
            <div className="w-20 h-20 rounded-[2rem] bg-gray-900 border border-gray-800 flex items-center justify-center">
              <Users className="w-8 h-8 text-gray-700" />
            </div>
            <div className="space-y-1">
                <p className="text-sm font-black text-white uppercase tracking-widest">Quiet in here...</p>
                <p className="text-xs font-medium max-w-[200px]">Be the first to spark a conversation with the attendees.</p>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.user_id === user.id;
            const showMetadata = idx === 0 || messages[idx - 1].user_id !== msg.user_id;
            
            return (
              <div key={msg.id || idx} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'} mb-1`}>
                {!isMe && showMetadata && (
                   <div className="w-8 h-8 rounded-xl bg-gray-800 overflow-hidden flex-shrink-0 mt-1">
                      <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${msg.user_id}`} alt="p" />
                   </div>
                )}
                {!isMe && !showMetadata && <div className="w-8 h-8 flex-shrink-0" />}

                <div className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} max-w-[80%]`}>
                  {showMetadata && (
                    <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1.5 px-1">
                      {isMe ? 'You' : (msg.profiles?.full_name || 'Resident')}
                    </span>
                  )}
                  <div 
                    className={`px-4 py-3 rounded-[1.5rem] shadow-xl ${
                      isMe 
                        ? 'bg-primary-500 text-white rounded-tr-none' 
                        : 'bg-gray-800 border border-gray-700 text-gray-100 rounded-tl-none'
                    }`}
                  >
                    <p className="text-sm font-medium leading-relaxed">{msg.content}</p>
                  </div>
                  <span className="text-[9px] font-bold text-gray-600 mt-1 px-1">
                    {format(new Date(msg.created_at || new Date()), 'h:mm a')}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="flex-none p-5 bg-gray-900/40 backdrop-blur-3xl border-t border-gray-800/50">
        <form onSubmit={handleSendMessage} className="flex gap-3">
          <input
            type="text"
            className="flex-1 bg-gray-800 border border-gray-700 text-white rounded-2xl px-5 py-4 outline-none focus:border-primary-500 transition-all placeholder-gray-500 font-medium text-sm shadow-inner"
            placeholder="Share something with the group..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            disabled={sending}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="bg-primary-500 hover:bg-primary-400 disabled:opacity-30 text-white rounded-2xl px-5 transition-all flex items-center justify-center active:scale-90 shadow-xl shadow-primary-500/20"
          >
            <Send size={20} strokeWidth={3} className="-mr-1 rotate-[-10deg]" />
          </button>
        </form>
      </div>
    </div>
  );
}
