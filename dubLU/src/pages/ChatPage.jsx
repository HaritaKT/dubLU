import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { supabase } from '../api/supabase';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Send, Users } from 'lucide-react';
import { format } from 'date-fns';

export default function ChatPage() {
  const { eventId } = useParams();
  const { user, profile } = useAuth();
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

    // Set up Realtime subscription
    const channel = supabase
      .channel(`room:${eventId}`)
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `event_id=eq.${eventId}` },
        payload => {
          // Add new message to state and try to fetch user info if needed
          const newMsg = payload.new;
          // In a real production app we'd fetch the nested profile relation for the new message as well.
          // For simplicity, we just add it. It won't have the profile attached immediately unless we fetch it.
          // We can fetch the specific user profile, or attach a dummy until refresh.
          fetchProfileForMessage(newMsg).then(msgWithProfile => {
            setMessages(prev => [...prev, msgWithProfile]);
          });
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

  const fetchProfileForMessage = async (msg) => {
    const { data } = await supabase.from('profiles').select('full_name, avatar_url').eq('id', msg.user_id).single();
    return { ...msg, profiles: data };
  };

  const fetchInitialData = async () => {
    try {
      // Check permission / participation
      const { data: myPart, error: partError } = await supabase
        .from('participation')
        .select('*')
        .eq('event_id', eventId)
        .eq('user_id', user.id)
        .single();

      if (partError || !myPart) {
        alert("You must join the event to access the chat.");
        navigate(`/events/${eventId}`);
        return;
      }

      // Fetch event
      const { data: eventData } = await supabase.from('events').select('title').eq('id', eventId).single();
      setEvent(eventData);

      // Fetch messages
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
      alert('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (loading) return <div className="p-8 text-center">Loading chat...</div>;

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] glass-card rounded-2xl overflow-hidden border border-gray-800">
      {/* Header */}
      <div className="flex-none p-4 border-b border-gray-800 bg-gray-900/80 backdrop-blur-md flex items-center justify-between">
        <div className="flex items-center">
          <Link to={`/events/${eventId}`} className="mr-3 text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="font-bold text-white text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
              {event?.title}
            </h2>
            <p className="text-xs text-gray-400 flex items-center mt-0.5">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5 animate-pulse"></span>
              Live Community Chat
            </p>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-gray-500 space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-gray-800/50 flex items-center justify-center">
              <Users className="w-8 h-8 text-gray-600" />
            </div>
            <p className="max-w-xs">You are early! Be the first to send a message to the community.</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.user_id === user.id;
            const showName = !isMe && (idx === 0 || messages[idx - 1].user_id !== msg.user_id);
            
            return (
              <div key={msg.id || idx} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                {showName && (
                  <span className="text-xs font-medium text-gray-400 mb-1 ml-1">
                    {msg.profiles?.full_name || 'Anonymous User'}
                  </span>
                )}
                <div 
                  className={`max-w-[75%] md:max-w-md px-4 py-2.5 rounded-2xl relative group ${
                    isMe 
                      ? 'bg-primary-600 text-white rounded-tr-sm shadow-md shadow-primary-900/20' 
                      : 'bg-gray-800 border border-gray-700 text-gray-100 rounded-tl-sm'
                  }`}
                >
                  <p className="text-[15px] leading-relaxed break-words">{msg.content}</p>
                  
                  {/* Timestamp tooltip on hover or at bottom */}
                  <div className={`mt-1 text-[10px] opacity-60 flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    {format(new Date(msg.created_at || new Date()), 'h:mm a')}
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="flex-none p-4 bg-gray-900/90 border-t border-gray-800">
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <input
            type="text"
            className="flex-1 bg-gray-800 border border-gray-700 text-white rounded-xl px-4 py-3 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/50 transition-all placeholder-gray-500"
            placeholder="Type a message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            disabled={sending}
          />
          <button
            type="submit"
            disabled={!newMessage.trim() || sending}
            className="bg-primary-600 hover:bg-primary-500 disabled:opacity-50 disabled:bg-gray-700 text-white rounded-xl px-4 py-3 font-medium transition-all flex items-center justify-center active:scale-95 shadow-lg shadow-primary-600/20"
          >
            <Send className="w-5 h-5 -ml-0.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
