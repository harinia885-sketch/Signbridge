import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  User,
  Settings,
  Bell,
  Moon,
  Sun,
  Shield,
  HelpCircle,
  ChevronRight,
  LogOut,
  Edit3,
  Camera,
  Volume2,
  Type,
  Globe,
  Accessibility,
  Check,
  X,
} from 'lucide-react';

const PROFILE_KEY  = 'signbridge_user_profile';
const SETTINGS_KEY = 'signbridge_user_settings';

const DEFAULT_PROFILE = {
  name: 'Your Name',
  email: '',
  joined: new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' }),
};

const DEFAULT_SETTINGS = {
  darkMode: false,
  highContrast: false,
  largeText: false,
  notifications: true,
  language: 'English',
  voiceOutput: true,
};

function loadProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null');
    return saved || DEFAULT_PROFILE;
  } catch {
    return DEFAULT_PROFILE;
  }
}

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    return saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// Reads real stats from the rest of the app's localStorage, instead of
// hardcoding "Intermediate / 12 / 32". Falls back to sensible defaults
// when nothing has been recorded yet.
function loadRealStats() {
  let trainedSignsCount = 0;
  try {
    const model = JSON.parse(localStorage.getItem('signbridge_custom_signs_v1') || '[]');
    trainedSignsCount = Array.isArray(model) ? model.length : 0;
  } catch (_) {}

  let contactsCount = 0;
  try {
    const contacts = JSON.parse(localStorage.getItem('signbridge_emergency_contacts') || '[]');
    contactsCount = Array.isArray(contacts) ? contacts.length : 0;
  } catch (_) {}

  const level =
    trainedSignsCount >= 10 ? 'Advanced' :
    trainedSignsCount >= 3  ? 'Intermediate' :
    'Beginner';

  return { level, trainedSignsCount, contactsCount };
}

export default function UserProfiles({ onSignOut }) {
  const [profile, setProfile]   = useState(loadProfile);
  const [settings, setSettings] = useState(loadSettings);
  const [stats, setStats]       = useState(loadRealStats);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName]   = useState(profile.name);
  const [editEmail, setEditEmail] = useState(profile.email);
  const fileInputRef = useRef(null);
  const [avatarUrl, setAvatarUrl] = useState(() => localStorage.getItem('signbridge_user_avatar') || null);

  // Persist profile + settings whenever they change.
  useEffect(() => {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  // Actually APPLY dark mode / high contrast / large text to the
  // document, instead of just storing a flag nothing reacts to.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', settings.darkMode);
    document.documentElement.classList.toggle('high-contrast', settings.highContrast);
    document.documentElement.classList.toggle('large-text', settings.largeText);
  }, [settings.darkMode, settings.highContrast, settings.largeText]);

  // Refresh stats when this screen regains focus (e.g. user just came
  // back from training signs or adding contacts elsewhere).
  useEffect(() => {
    const refresh = () => setStats(loadRealStats());
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, []);

  const toggleSetting = useCallback((key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const saveProfileEdit = () => {
    if (!editName.trim()) return;
    setProfile((prev) => ({ ...prev, name: editName.trim(), email: editEmail.trim() }));
    setIsEditing(false);
  };

  const cancelProfileEdit = () => {
    setEditName(profile.name);
    setEditEmail(profile.email);
    setIsEditing(false);
  };

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setAvatarUrl(dataUrl);
      try {
        localStorage.setItem('signbridge_user_avatar', dataUrl);
      } catch (err) {
        console.warn('Avatar too large to save to localStorage:', err);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSignOut = () => {
    if (!window.confirm('Sign out? Your saved contacts and trained signs will stay on this device.')) return;
    onSignOut?.();
  };

  const settingsGroups = [
    {
      title: 'Appearance',
      items: [
        {
          id: 'darkMode',
          label: 'Dark Mode',
          icon: settings.darkMode ? Moon : Sun,
          value: settings.darkMode,
          onChange: () => toggleSetting('darkMode'),
          color: 'from-violet-500 to-purple-600',
        },
        {
          id: 'highContrast',
          label: 'High Contrast',
          icon: Accessibility,
          value: settings.highContrast,
          onChange: () => toggleSetting('highContrast'),
          color: 'from-sky-500 to-blue-600',
        },
        {
          id: 'largeText',
          label: 'Large Text',
          icon: Type,
          value: settings.largeText,
          onChange: () => toggleSetting('largeText'),
          color: 'from-emerald-500 to-teal-600',
        },
      ],
    },
    {
      title: 'Preferences',
      items: [
        {
          id: 'notifications',
          label: 'Notifications',
          icon: Bell,
          value: settings.notifications,
          onChange: () => toggleSetting('notifications'),
          color: 'from-amber-500 to-orange-600',
        },
        {
          id: 'language',
          label: 'Language',
          icon: Globe,
          value: settings.language,
          action: true,
          color: 'from-cyan-500 to-sky-600',
        },
        {
          id: 'voice',
          label: 'Voice Output',
          icon: Volume2,
          value: settings.voiceOutput,
          onChange: () => toggleSetting('voiceOutput'),
          color: 'from-rose-500 to-pink-600',
        },
      ],
    },
    {
      title: 'Account',
      items: [
        {
          id: 'security',
          label: 'Security',
          icon: Shield,
          action: true,
          color: 'from-green-500 to-emerald-600',
        },
        {
          id: 'help',
          label: 'Help & Support',
          icon: HelpCircle,
          action: true,
          color: 'from-blue-500 to-indigo-600',
        },
      ],
    },
  ];

  return (
    <div className="page-enter px-5 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Profile</h1>
          <p className="text-sm text-[var(--text-secondary)]">Manage your account</p>
        </div>
        <button className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-soft">
          <Settings className="h-5 w-5" />
        </button>
      </div>

      {/* Profile Card */}
      <div className="glass-card p-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-sky-500 to-blue-600 text-white text-2xl font-bold shadow-lg overflow-hidden">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Profile" className="h-full w-full object-cover" />
              ) : (
                profile.name.charAt(0).toUpperCase()
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              onClick={handleAvatarClick}
              className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md"
            >
              <Camera className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1">
            {isEditing ? (
              <div className="flex flex-col gap-2">
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-semibold outline-none focus:border-sky-400"
                />
                <input
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="Email (optional)"
                  type="email"
                  className="w-full rounded-lg border border-gray-200 px-3 py-1.5 text-xs outline-none focus:border-sky-400"
                />
                <div className="flex gap-2 mt-1">
                  <button
                    onClick={saveProfileEdit}
                    className="flex items-center gap-1 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 px-3 py-1 text-xs font-semibold text-white"
                  >
                    <Check className="h-3.5 w-3.5" /> Save
                  </button>
                  <button
                    onClick={cancelProfileEdit}
                    className="flex items-center gap-1 rounded-lg bg-[var(--bg-secondary)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <p className="text-xl font-bold text-[var(--text-primary)]">{profile.name}</p>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-secondary)] text-[var(--text-tertiary)]"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="text-sm text-[var(--text-secondary)]">{profile.email || 'No email set'}</p>
                <p className="text-xs text-[var(--text-tertiary)]">Member since {profile.joined}</p>
              </>
            )}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-3 text-center">
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.level}</p>
            <p className="text-xs text-[var(--text-secondary)]">Level</p>
          </div>
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-3 text-center">
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.trainedSignsCount}</p>
            <p className="text-xs text-[var(--text-secondary)]">Custom Signs</p>
          </div>
          <div className="rounded-2xl bg-[var(--bg-secondary)] p-3 text-center">
            <p className="text-lg font-bold text-[var(--text-primary)]">{stats.contactsCount}</p>
            <p className="text-xs text-[var(--text-secondary)]">Contacts</p>
          </div>
        </div>
      </div>

      {/* Settings Groups */}
      {settingsGroups.map((group) => (
        <div key={group.title} className="mb-6">
          <h2 className="text-sm font-semibold text-[var(--text-tertiary)] uppercase tracking-wide mb-3">
            {group.title}
          </h2>
          <div className="flex flex-col gap-2">
            {group.items.map((item) => (
              <div key={item.id} className="glass-card p-4 flex items-center gap-4">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${item.color} text-white shadow-soft`}>
                  <item.icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-[var(--text-primary)]">{item.label}</p>
                  {item.value !== undefined && typeof item.value === 'string' && (
                    <p className="text-sm text-[var(--text-secondary)]">{item.value}</p>
                  )}
                </div>
                {item.onChange ? (
                  <button
                    onClick={item.onChange}
                    className={`relative h-7 w-12 rounded-full transition-colors duration-200 ${
                      item.value ? 'bg-gradient-to-r from-sky-500 to-blue-600' : 'bg-[var(--bg-tertiary)]'
                    }`}
                  >
                    <div
                      className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-transform duration-200 ${
                        item.value ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                ) : item.action ? (
                  <ChevronRight className="h-5 w-5 text-[var(--text-tertiary)]" />
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Sign Out */}
      <button
        onClick={handleSignOut}
        className="w-full glass-card p-4 flex items-center gap-4 text-red-500 hover:bg-red-50 transition"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-red-500">
          <LogOut className="h-5 w-5" />
        </div>
        <span className="font-medium">Sign Out</span>
      </button>
    </div>
  );
}