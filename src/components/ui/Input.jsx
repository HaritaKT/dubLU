import React from 'react';

export function Input({ 
  label,
  error,
  ...props 
}) {
  const inputId = props.id || props.name;
  return (
    <div className="flex flex-col space-y-1.5 w-full">
      {label && <label htmlFor={inputId} className="text-sm font-medium text-gray-300">{label}</label>}
      <input 
        id={inputId}
        className={`bg-gray-900 border text-white rounded-lg px-4 py-2.5 outline-none transition-colors 
          ${error ? 'border-red-500 focus:border-red-500' : 'border-gray-700 focus:border-primary-500'} 
          focus:ring-1 ${error ? 'focus:ring-red-500' : 'focus:ring-primary-500 placeholder-gray-500'}`}
        {...props}
      />
      {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
    </div>
  );
}

export function Textarea({ 
  label,
  error,
  ...props 
}) {
  const textareaId = props.id || props.name;
  return (
    <div className="flex flex-col space-y-1.5 w-full">
      {label && <label htmlFor={textareaId} className="text-sm font-medium text-gray-300">{label}</label>}
      <textarea 
        id={textareaId}
        className={`bg-gray-900 border text-white rounded-lg px-4 py-2.5 outline-none transition-colors min-h-[100px] resize-y
          ${error ? 'border-red-500 focus:border-red-500' : 'border-gray-700 focus:border-primary-500'} 
          focus:ring-1 ${error ? 'focus:ring-red-500' : 'focus:ring-primary-500 placeholder-gray-500'}`}
        {...props}
      />
      {error && <span className="text-xs text-red-500 mt-1">{error}</span>}
    </div>
  );
}
