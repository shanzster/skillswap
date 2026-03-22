'use client';

import { useState, useRef, useEffect } from 'react';

const PREDEFINED_SKILLS = [
  'Programming', 'Web Development', 'Mobile Development', 'Data Science',
  'Machine Learning', 'UI/UX Design', 'Graphic Design', 'Digital Marketing',
  'Content Writing', 'Video Editing', 'Photography', 'Music Production',
  'Language Teaching', 'Mathematics', 'Physics', 'Chemistry',
  'Biology', 'Cooking', 'Fitness Training', 'Yoga',
];

interface SkillsSelectorProps {
  selectedSkills: string[];
  onChange: (skills: string[]) => void;
  placeholder?: string;
}

export default function SkillsSelector({
  selectedSkills,
  onChange,
  placeholder = 'Select or add skills',
}: SkillsSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [customSkill, setCustomSkill] = useState('');
  const [showCustomInput, setShowCustomInput] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setShowCustomInput(false);
        setCustomSkill('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleSkill = (skill: string) => {
    onChange(selectedSkills.includes(skill)
      ? selectedSkills.filter(s => s !== skill)
      : [...selectedSkills, skill]);
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (trimmed && !selectedSkills.includes(trimmed)) {
      onChange([...selectedSkills, trimmed]);
      setCustomSkill('');
      setShowCustomInput(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>

      {/* Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen(o => !o)}
        className="w-full min-h-[52px] px-4 py-3 rounded-2xl text-left transition-all"
        style={{
          background: '#f0f4f8',
          boxShadow: isOpen
            ? 'inset 4px 4px 8px #c8d0dc, inset -4px -4px 8px #ffffff, 0 0 0 2px #2563eb'
            : 'inset 4px 4px 8px #c8d0dc, inset -4px -4px 8px #ffffff',
        }}
      >
        {selectedSkills.length === 0 ? (
          <span className="text-sm text-[#94a3b8]">{placeholder}</span>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {selectedSkills.map(skill => (
              <span
                key={skill}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold text-white"
                style={{
                  background: '#2563eb',
                  boxShadow: '2px 2px 5px rgba(37,99,235,0.3), -1px -1px 3px #fff',
                }}
              >
                {skill}
                <button
                  type="button"
                  onClick={e => { e.stopPropagation(); onChange(selectedSkills.filter(s => s !== skill)); }}
                  className="ml-0.5 opacity-80 hover:opacity-100"
                >
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </span>
            ))}
          </div>
        )}
      </button>

      {/* Chevron */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
        <svg
          className="w-4 h-4 text-[#94a3b8] transition-transform duration-200"
          style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div
          className="absolute z-50 w-full mt-2 rounded-2xl overflow-hidden"
          style={{
            background: '#f0f4f8',
            boxShadow: '8px 8px 20px #c8d0dc, -8px -8px 20px #ffffff',
          }}
        >
          <div className="max-h-56 overflow-y-auto p-2">
            {PREDEFINED_SKILLS.map(skill => {
              const selected = selectedSkills.includes(skill);
              return (
                <button
                  key={skill}
                  type="button"
                  onClick={() => toggleSkill(skill)}
                  className="w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between transition-all mb-0.5"
                  style={selected ? {
                    background: '#f0f4f8',
                    boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff',
                  } : {}}
                >
                  <span className={`text-sm font-medium ${selected ? 'text-[#2563eb]' : 'text-[#1a1a2e]'}`}>
                    {skill}
                  </span>
                  {selected && (
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: '#84cc16', boxShadow: '2px 2px 4px rgba(132,204,22,0.3)' }}
                    >
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Custom skill */}
          <div
            className="border-t p-3"
            style={{ borderColor: '#d1dae6' }}
          >
            {!showCustomInput ? (
              <button
                type="button"
                onClick={() => setShowCustomInput(true)}
                className="w-full text-left px-3 py-2 rounded-xl text-sm font-semibold text-[#2563eb] flex items-center gap-2 transition-all"
              >
                <span className="text-lg leading-none">+</span>
                Add custom skill
              </button>
            ) : (
              <div className="flex gap-2">
                <div
                  className="flex-1 flex items-center px-3 py-2 rounded-xl"
                  style={{ background: '#f0f4f8', boxShadow: 'inset 3px 3px 6px #c8d0dc, inset -3px -3px 6px #ffffff' }}
                >
                  <input
                    type="text"
                    value={customSkill}
                    onChange={e => setCustomSkill(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addCustomSkill(); } }}
                    placeholder="Skill name"
                    className="flex-1 bg-transparent text-sm text-[#1a1a2e] placeholder:text-[#94a3b8] outline-none"
                    autoFocus
                  />
                </div>
                <button
                  type="button"
                  onClick={addCustomSkill}
                  className="px-4 py-2 rounded-xl text-sm font-bold text-white transition-all active:scale-95"
                  style={{
                    background: '#2563eb',
                    boxShadow: '3px 3px 8px rgba(37,99,235,0.3), -2px -2px 4px #fff',
                  }}
                >
                  Add
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
