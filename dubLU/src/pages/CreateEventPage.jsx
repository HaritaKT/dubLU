import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../api/supabase';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';

export default function CreateEventPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Social',
    date: '',
    time: '',
    location: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const eventDateStr = `${formData.date}T${formData.time}:00`;
      const eventDate = new Date(eventDateStr);

      const { data, error: insertError } = await supabase
        .from('events')
        .insert({
          title: formData.title,
          description: formData.description,
          category: formData.category,
          event_date: eventDate.toISOString(),
          location: formData.location,
          creator_id: user.id
        })
        .select()
        .single();

      if (insertError) throw insertError;
      
      // Auto-join is handled by database trigger
      navigate(`/events/${data.id}`);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to create event. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="glass-card p-6 md:p-8 rounded-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <h1 className="text-2xl md:text-3xl font-bold mb-2">Create New Event</h1>
        <p className="text-gray-400 mb-8">Bring people together by hosting an event on campus.</p>

        {error && (
          <div className="bg-red-500/10 border border-red-500/50 p-4 rounded-xl text-red-400 mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
          <Input
            label="Event Title"
            name="title"
            required
            placeholder="E.g., Friday Campus Hackathon"
            value={formData.title}
            onChange={handleChange}
          />

          <Textarea
            label="Description"
            name="description"
            required
            placeholder="What's this event about? Who should join?"
            value={formData.description}
            onChange={handleChange}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Date"
              name="date"
              type="date"
              required
              value={formData.date}
              onChange={handleChange}
            />
            <Input
              label="Time"
              name="time"
              type="time"
              required
              value={formData.time}
              onChange={handleChange}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="Location"
              name="location"
              required
              placeholder="e.g., Student Union, Room 204"
              value={formData.location}
              onChange={handleChange}
            />
            
            <div className="flex flex-col space-y-1.5 w-full">
              <label className="text-sm font-medium text-gray-300">Category</label>
              <select
                name="category"
                className="bg-gray-900 border border-gray-700 text-white rounded-lg px-4 py-2.5 outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-colors"
                value={formData.category}
                onChange={handleChange}
              >
                <option value="Social">Social</option>
                <option value="Academic">Academic</option>
                <option value="Sports">Sports</option>
                <option value="Workshop">Workshop</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-800 flex justify-end">
            <Button
              type="button"
              variant="ghost"
              className="mr-4"
              onClick={() => navigate('/discover')}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={loading}>
              Create & Join Event
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
