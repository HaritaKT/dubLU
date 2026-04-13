import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../api/supabase';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Input';
import {
  Plus,
  X,
  ChevronLeft
} from 'lucide-react';

const SUGGESTED_TAGS = ['Tech', 'Cultural', 'Sports', 'Workshop', 'Casual', 'Academic', 'Free Food', 'Networking'];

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
    location: '',
    max_capacity: '',
    poster_url: ''
  });

  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const addTag = (tag) => {
    const cleanTag = tag.trim();
    if (cleanTag && !tags.includes(cleanTag)) {
      setTags([...tags, cleanTag]);
    }
    setTagInput('');
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter(t => t !== tagToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate date + time up front
    if (!formData.date || !formData.time) {
      setError('Please select both a date and time for the event.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setLoading(false);
      return;
    }

    try {
      const eventDateStr = `${formData.date}T${formData.time}`;
      const eventDate = new Date(eventDateStr);

      if (isNaN(eventDate.getTime())) {
        throw new Error('Invalid date or time. Please check your inputs.');
      }

      const insertData = {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        event_date: eventDate.toISOString(),
        location: formData.location,
        poster_url: formData.poster_url || null,
        tags: tags,
        creator_id: user.id
      };

      console.log(insertData);

      if (formData.max_capacity) {
        insertData.max_capacity = parseInt(formData.max_capacity, 10);
      }

      // Using AbortController for proper request timeout without leaking promises
      const abortController = new AbortController();
      const timeoutId = setTimeout(() => abortController.abort(new Error('Request timed out. Please check your connection or database status.')), 15000);

      const submitPromise = supabase
        .from('events')
        .insert(insertData)
        .select()
        .single()
        .abortSignal(abortController.signal);

      const { data, error: insertError } = await submitPromise;
      clearTimeout(timeoutId);

      if (insertError) throw insertError;

      if (!data?.id) {
        throw new Error('Event saved but could not be retrieved — check Supabase RLS policies.');
      }

      navigate(`/events/${data.id}`);
    } catch (err) {
      console.error('Event Creation Error:', err);
      const errorMsg = err.message || 'Failed to create event.';
      setError(errorMsg);
      // Ensure the error is visible to the user
      alert(`Error creating event: ${errorMsg}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      // Guaranteed to disable the loading spinner
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto w-full pb-20">
      <button
        onClick={() => navigate(-1)}
        className="mb-6 flex items-center gap-2 text-gray-400 hover:text-white"
      >
        <ChevronLeft size={16} /> Back
      </button>

      <div className="glass-card p-8 rounded-3xl">
        <h1 className="text-3xl font-bold text-white mb-2">
          Create <span className="text-primary-400">Event</span>
        </h1>

        {error && (
          <div className="bg-red-500/10 border border-red-500 p-4 rounded-xl text-red-400 mb-6">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">

          <Input
            label="Event Title"
            name="title"
            required
            value={formData.title}
            onChange={handleChange}
          />

          <Textarea
            label="Description"
            name="description"
            required
            value={formData.description}
            onChange={handleChange}
          />

          <Input
            label="Poster URL"
            name="poster_url"
            value={formData.poster_url}
            onChange={handleChange}
          />

          <div className="grid grid-cols-2 gap-4">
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

          <Input
            label="Location"
            name="location"
            required
            value={formData.location}
            onChange={handleChange}
          />

          <Input
            label="Max Capacity"
            name="max_capacity"
            type="number"
            value={formData.max_capacity}
            onChange={handleChange}
          />

          <select
            name="category"
            className="w-full bg-gray-900 border border-gray-700 rounded-xl px-4 py-3"
            value={formData.category}
            onChange={handleChange}
          >
            <option value="Social">Social</option>
            <option value="Academic">Academic</option>
            <option value="Sports">Sports</option>
            <option value="Workshop">Workshop</option>
            <option value="Tech">Tech</option>
          </select>

          {/* TAGS */}
          <div>
            <div className="flex gap-2 mb-2">
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="flex-1 bg-gray-900 border border-gray-700 px-3 py-2 rounded"
                placeholder="Add tag"
              />
              <button type="button" onClick={() => addTag(tagInput)}>
                <Plus />
              </button>
            </div>

            <div className="flex gap-2 flex-wrap">
              {tags.map(tag => (
                <span key={tag} className="bg-gray-800 px-2 py-1 rounded flex items-center gap-1">
                  {tag}
                  <X size={12} onClick={() => removeTag(tag)} />
                </span>
              ))}
            </div>
          </div>

          <Button type="submit" isLoading={loading}>
            Create Event
          </Button>
        </form>
      </div>
    </div>
  );
}