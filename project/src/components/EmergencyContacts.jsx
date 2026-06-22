import React, { useState, useEffect, useCallback } from 'react';
import {
  Phone,
  Plus,
  Search,
  User,
  Heart,
  Shield,
  Star,
  ChevronRight,
  Edit3,
  Trash2,
  MessageCircle,
  X,
  MapPin,
  Send,
  CheckCircle2,
} from 'lucide-react';

const STORAGE_KEY = 'signbridge_emergency_contacts';

const DEFAULT_CONTACTS = [
  {
    id: 'default-police',
    name: 'Police',
    relation: 'Emergency',
    phone: '100',
    isFavorite: true,
    type: 'emergency',
    color: 'from-blue-500 to-indigo-600',
  },
  {
    id: 'default-ambulance',
    name: 'Ambulance',
    relation: 'Emergency',
    phone: '108',
    isFavorite: true,
    type: 'emergency',
    color: 'from-amber-500 to-orange-600',
  },
];

// FIX: personal contacts are stored SEPARATELY from the default
// emergency numbers. Previously, new contacts were appended to whatever
// list was already loaded (which started as the defaults), so they
// landed at the END of the list after Police/Ambulance and looked like
// "nothing happened" / "stuck on defaults". Now personal contacts have
// their own storage key and are always rendered FIRST, so adding one is
// immediately, unmistakably visible.
function loadPersonalContacts() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function savePersonalContacts(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('Failed to save contacts:', err);
  }
}

function getLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ error: 'Location not supported' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: pos.coords.latitude.toFixed(6),
        lng: pos.coords.longitude.toFixed(6),
      }),
      () => resolve({ error: 'Location unavailable' }),
      { timeout: 10000, enableHighAccuracy: true }
    );
  });
}

const TONE_CYCLE = [
  'from-rose-500 to-pink-600',
  'from-violet-500 to-purple-600',
  'from-teal-500 to-emerald-600',
  'from-sky-500 to-blue-600',
];

const EmergencyContacts = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [personalContacts, setPersonalContacts] = useState(loadPersonalContacts);
  const [location, setLocation] = useState(null);
  const [showAddForm, setShowAddForm] = useState(true); // open by default until they add one
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newRelation, setNewRelation] = useState('');
  const [alertSent, setAlertSent] = useState(false);

  useEffect(() => {
    getLocation().then(setLocation);
  }, []);

  // Combined list for display: personal contacts first (most relevant,
  // most recently added), then the fallback emergency numbers.
  const contacts = [...personalContacts, ...DEFAULT_CONTACTS];

  const persistPersonal = useCallback((list) => {
    setPersonalContacts(list);
    savePersonalContacts(list);
  }, []);

  const addContact = () => {
    if (!newName.trim() || !newPhone.trim()) return;
    const next = [
      {
        id: Date.now(),
        name: newName.trim(),
        relation: newRelation.trim() || 'Contact',
        phone: newPhone.trim(),
        isFavorite: true,
        type: 'family',
        color: TONE_CYCLE[personalContacts.length % TONE_CYCLE.length],
      },
      ...personalContacts, // newest first
    ];
    persistPersonal(next);
    setNewName(''); setNewPhone(''); setNewRelation('');
  };

  const removeContact = (id) => {
    persistPersonal(personalContacts.filter((c) => c.id !== id));
  };

  const toggleFavorite = (id) => {
    persistPersonal(personalContacts.map((c) => c.id === id ? { ...c, isFavorite: !c.isFavorite } : c));
  };

  const messageContact = (contact) => {
    const mapsUrl = location?.lat
      ? `https://maps.google.com/?q=${location.lat},${location.lng}`
      : 'Location unavailable';
    const text = encodeURIComponent(
      `EMERGENCY ALERT from SignBridge\n\nI need help!\n\nMy location: ${mapsUrl}`
    );
    window.open(`https://wa.me/${contact.phone.replace(/\D/g, '')}?text=${text}`, '_blank');
  };

  const callContact = (contact) => {
    window.location.href = `tel:${contact.phone}`;
  };

  const alertAll = () => {
    // Only message contacts that have a real WhatsApp-capable number
    // (skip 3-digit emergency lines like 100/108 -- WhatsApp can't
    // reach those).
    const real = contacts.filter((c) => c.phone.replace(/\D/g, '').length >= 8);
    if (!real.length) return;
    real.forEach((c, i) => setTimeout(() => messageContact(c), i * 500));
    setAlertSent(true);
    setTimeout(() => setAlertSent(false), 4000);
  };

  const filteredContacts = contacts.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.relation.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getTypeIcon = (type) => {
    switch (type) {
      case 'family':
        return Heart;
      case 'medical':
        return Shield;
      case 'emergency':
        return Star;
      default:
        return User;
    }
  };

  return (
    <div className="page-enter px-5 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Emergency Contacts</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {personalContacts.length === 0
              ? 'Add your first personal contact below'
              : 'Manage your emergency contacts'}
          </p>
        </div>
        <button
          onClick={() => setShowAddForm((v) => !v)}
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-soft"
        >
          {showAddForm ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
        </button>
      </div>

      {/* Add contact form -- this is the ONLY way to add a real,
          WhatsApp-reachable personal contact. Open by default when the
          list is empty so it's impossible to miss. */}
      {showAddForm && (
        <div className="glass-card p-4 mb-6 flex flex-col gap-3 border-2 border-sky-500/30">
          <p className="text-sm font-semibold text-[var(--text-primary)]">Add a personal contact</p>
          <input
            type="text"
            placeholder="Name (e.g. Mom)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full bg-transparent outline-none border border-[var(--text-tertiary)]/30 rounded-xl px-3 py-2 text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
          />
          <input
            type="text"
            placeholder="Relation (e.g. Sister, Doctor)"
            value={newRelation}
            onChange={(e) => setNewRelation(e.target.value)}
            className="w-full bg-transparent outline-none border border-[var(--text-tertiary)]/30 rounded-xl px-3 py-2 text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
          />
          <input
            type="tel"
            placeholder="WhatsApp number with country code, e.g. 919876543210"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            className="w-full bg-transparent outline-none border border-[var(--text-tertiary)]/30 rounded-xl px-3 py-2 text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
          />
          <button
            onClick={addContact}
            disabled={!newName.trim() || !newPhone.trim()}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white py-2.5 font-semibold disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> Save contact
          </button>
        </div>
      )}

      <button
        onClick={alertAll}
        className={`mb-6 w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 font-semibold text-white shadow-soft transition ${
          alertSent ? 'bg-gradient-to-br from-emerald-500 to-green-600' : 'bg-gradient-to-br from-red-500 to-rose-600'
        }`}
      >
        {alertSent ? (
          <><CheckCircle2 className="h-5 w-5" /> Alert sent with your location</>
        ) : (
          <><Send className="h-5 w-5" /> Send emergency alert to everyone</>
        )}
      </button>

      {location && (
        <p className="mb-6 -mt-3 flex items-center gap-1.5 text-xs text-[var(--text-tertiary)]">
          <MapPin className="h-3.5 w-3.5" />
          {location.error ? location.error : `Location ready (${location.lat}, ${location.lng})`}
        </p>
      )}

      <div className="mb-6 glass-card p-4 flex items-center gap-3">
        <Search className="h-5 w-5 text-[var(--text-tertiary)]" />
        <input
          type="text"
          placeholder="Search contacts..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]"
        />
      </div>

      {personalContacts.length > 0 && (
        <div className="mb-6">
          <div className="section-header">
            <h2 className="section-title">Your contacts</h2>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 horizontal-scroll">
            {personalContacts.map((contact) => (
              <button
                key={contact.id}
                onClick={() => callContact(contact)}
                className="glass-card p-4 min-w-[150px] flex flex-col items-center gap-3 text-center group cursor-pointer"
              >
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${contact.color} text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  <Phone className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-semibold text-sm text-[var(--text-primary)]">{contact.name}</p>
                  <p className="text-xs text-[var(--text-tertiary)]">{contact.relation}</p>
                </div>
                <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="section-header">
          <h2 className="section-title">All Contacts</h2>
          <span className="text-sm text-[var(--text-tertiary)]">{filteredContacts.length} contacts</span>
        </div>
        <div className="flex flex-col gap-3">
          {filteredContacts.map((contact) => {
            const TypeIcon = getTypeIcon(contact.type);
            const isPersonal = !String(contact.id).startsWith('default-');
            return (
              <div key={contact.id} className="emergency-contact-card group">
                <button
                  onClick={() => isPersonal && toggleFavorite(contact.id)}
                  className={`contact-avatar bg-gradient-to-br ${contact.color}`}
                  title={isPersonal ? (contact.isFavorite ? 'Remove from favorites' : 'Add to favorites') : 'Default emergency number'}
                >
                  <TypeIcon className="h-6 w-6" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[var(--text-primary)]">{contact.name}</p>
                  <p className="text-sm text-[var(--text-secondary)]">{contact.relation}</p>
                  <p className="text-xs text-[var(--text-tertiary)]">{contact.phone}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => callContact(contact)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 text-white shadow-soft transition hover:scale-110"
                  >
                    <Phone className="h-4 w-4" />
                  </button>
                  {isPersonal && (
                    <button
                      onClick={() => messageContact(contact)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-[var(--text-tertiary)] transition hover:text-[var(--accent-primary)]"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </button>
                  )}
                  {isPersonal && (
                    <button
                      onClick={() => removeContact(contact.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--bg-secondary)] text-[var(--text-tertiary)] transition hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default EmergencyContacts;