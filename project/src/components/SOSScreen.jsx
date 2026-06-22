import React, { useState, useEffect, useRef } from 'react';
import {
  Siren,
  Phone,
  MapPin,
  Shield,
  ChevronLeft,
  AlertTriangle,
  Navigation,
  Clock,
  Heart,
  MessageCircle,
  CheckCircle2,
} from 'lucide-react';

const CONTACTS_KEY = 'signbridge_emergency_contacts';

const DEFAULT_CONTACTS = [
  { id: 'default-police', name: 'Police', relation: 'Emergency', phone: '100', color: 'from-blue-500 to-indigo-600' },
  { id: 'default-ambulance', name: 'Ambulance', relation: 'Emergency', phone: '108', color: 'from-amber-500 to-orange-600' },
];

function loadContacts() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONTACTS_KEY) || '[]');
    const personal = Array.isArray(saved) ? saved : [];
    // Personal contacts first (most relevant), defaults as fallback --
    // matches EmergencyContacts.jsx's storage scheme exactly so both
    // screens always show the same list.
    return [...personal, ...DEFAULT_CONTACTS];
  } catch {
    return DEFAULT_CONTACTS;
  }
}

function getLocation() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ error: 'Location not supported on this device' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: pos.coords.latitude.toFixed(6),
        lng: pos.coords.longitude.toFixed(6),
      }),
      (err) => resolve({ error: err.message || 'Location unavailable' }),
      { timeout: 10000, enableHighAccuracy: true }
    );
  });
}

function speakHelp() {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance('I need help, please assist me immediately');
  u.rate = 0.88;
  window.speechSynthesis.speak(u);
}

// Real WhatsApp send -- one contact.
function messageContact(contact, location) {
  const mapsUrl = location?.lat
    ? `https://maps.google.com/?q=${location.lat},${location.lng}`
    : 'Location unavailable';
  const text = encodeURIComponent(
    `EMERGENCY ALERT from SignBridge\n\nI need immediate help!\n\nMy location: ${mapsUrl}\n\n-- Sent via SignBridge Emergency System`
  );
  window.open(`https://wa.me/${contact.phone.replace(/\D/g, '')}?text=${text}`, '_blank');
}

const SOSScreen = ({ onBack, onManageContacts, autoTrigger = false }) => {
  const [contacts] = useState(loadContacts);
  const [location, setLocation] = useState(null);
  const [locStatus, setLocStatus] = useState('loading'); // loading | done | error
  const [alertSent, setAlertSent] = useState(false);
  const hasAutoSent = useRef(false);

  // Always grab location for display, regardless of autoTrigger --
  // the actual alert-sending now happens once, centrally, in App.tsx's
  // handleEmergencyDetected() via triggerEmergencyAlert(). This effect
  // only keeps the Live Location card accurate.
  useEffect(() => {
    getLocation().then((loc) => {
      setLocation(loc);
      setLocStatus(loc.error ? 'error' : 'done');
    });
  }, []);

  // If autoTrigger is explicitly requested (e.g. this screen is opened
  // directly, not via the Emergency gesture flow), send the alert here
  // instead of relying on App.tsx having already done it.
  useEffect(() => {
    if (!autoTrigger || hasAutoSent.current) return;
    hasAutoSent.current = true;

    speakHelp();

    getLocation().then((loc) => {
      contacts.forEach((c, i) => {
        setTimeout(() => messageContact(c, loc), i * 600);
      });
      setAlertSent(true);
      setTimeout(() => setAlertSent(false), 5000);
    });
  }, [autoTrigger, contacts]);

  const handleShareLocation = () => {
    if (!location || location.error) return;
    contacts.forEach((c, i) => setTimeout(() => messageContact(c, location), i * 500));
    setAlertSent(true);
    setTimeout(() => setAlertSent(false), 4000);
  };

  const handleCallContact = (contact) => {
    window.location.href = `tel:${contact.phone}`;
  };

  const locationUrl = location?.lat
    ? `https://maps.google.com/?q=${location.lat},${location.lng}`
    : null;

  return (
    <div className="page-enter min-h-screen bg-gradient-to-b from-red-950 via-red-900 to-red-950 text-white">
      {/* Header */}
      <div className="px-5 pt-6 pb-4 flex items-center gap-4">
        <button
          onClick={onBack}
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm transition hover:bg-white/20"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <div>
          <h1 className="text-xl font-bold">Emergency SOS</h1>
          <p className="text-sm text-red-200">Quick access to emergency services</p>
        </div>
      </div>

      {alertSent && (
        <div className="mx-5 mb-2 flex items-center gap-2 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 px-4 py-3 text-sm font-semibold text-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          Alert sent to {contacts.length} contact{contacts.length !== 1 ? 's' : ''} with your location
        </div>
      )}

      <div className="px-5 py-4">
        {/* Main SOS Button */}
        <div className="mb-8 flex flex-col items-center">
          <button
            onClick={handleShareLocation}
            className="relative flex h-40 w-40 items-center justify-center rounded-full bg-gradient-to-br from-red-500 via-red-600 to-rose-700 text-white shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95"
          >
            <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-20" />
            <div className="absolute -inset-4 rounded-full border-2 border-red-500/30 animate-pulse" />
            <div className="absolute -inset-8 rounded-full border border-red-500/20 animate-pulse delay-300" />
            <div className="relative flex flex-col items-center gap-1">
              <Siren className="h-10 w-10" />
              <span className="text-2xl font-bold">SOS</span>
            </div>
          </button>
          <p className="mt-4 text-center text-red-200 text-sm">
            {autoTrigger
              ? 'Alert already sent automatically -- tap to resend'
              : 'Tap to send an alert with your location'}
          </p>
        </div>

        {/* Quick Emergency Actions */}
        <div className="mb-8 grid grid-cols-2 gap-4">
          <a
            href="tel:112"
            className="glass-dark p-5 rounded-3xl flex flex-col items-center gap-3 text-center transition hover:bg-white/10"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg">
              <Phone className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold">Call emergency</p>
              <p className="text-xs text-red-200">112 -- emergency services</p>
            </div>
          </a>
          <button
            onClick={handleShareLocation}
            disabled={!location || locStatus !== 'done'}
            className="glass-dark p-5 rounded-3xl flex flex-col items-center gap-3 text-center transition hover:bg-white/10 disabled:opacity-50"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 shadow-lg">
              <Navigation className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold">Share location</p>
              <p className="text-xs text-red-200">Send live location</p>
            </div>
          </button>
        </div>

        {/* Live Location Status */}
        <div className="mb-8 glass-dark p-5 rounded-3xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600">
              <MapPin className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold">Live location</p>
              <p className="text-xs text-red-200">Sharing with emergency contacts</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <div className={`h-2 w-2 rounded-full ${locStatus === 'done' ? 'bg-green-400 animate-pulse' : locStatus === 'error' ? 'bg-red-400' : 'bg-amber-400 animate-pulse'}`} />
              <span className={`text-xs ${locStatus === 'done' ? 'text-green-400' : locStatus === 'error' ? 'text-red-300' : 'text-amber-300'}`}>
                {locStatus === 'done' ? 'Active' : locStatus === 'error' ? 'Failed' : 'Locating...'}
              </span>
            </div>
          </div>
          <div className="rounded-2xl bg-black/30 p-4 flex items-center gap-3">
            <Navigation className="h-5 w-5 text-sky-400" />
            <div>
              {locStatus === 'loading' && (
                <p className="text-sm font-medium">Getting your location...</p>
              )}
              {locStatus === 'error' && (
                <p className="text-sm font-medium text-red-300">{location?.error || 'Could not get location'}</p>
              )}
              {locStatus === 'done' && locationUrl && (
                <>
                  <a href={locationUrl} target="_blank" rel="noreferrer" className="text-sm font-medium underline">
                    {location.lat}, {location.lng}
                  </a>
                  <p className="text-xs text-red-200">Tap to open in Google Maps</p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Emergency Contacts Carousel */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold">Emergency contacts</h2>
            <div className="flex items-center gap-3">
              <span className="text-sm text-red-300">{contacts.length} saved</span>
              <button
                onClick={onManageContacts}
                className="text-sm text-red-300 underline hover:text-red-100"
              >
                Manage
              </button>
            </div>
          </div>

          {contacts.every((c) => String(c.id).startsWith('default-')) && (
            <button
              onClick={onManageContacts}
              className="mb-3 w-full flex items-center justify-center gap-2 rounded-2xl bg-white/10 hover:bg-white/15 px-4 py-3 text-sm font-semibold text-white transition"
            >
              + Add a personal contact (family, doctor, friend)
            </button>
          )}

          <div className="flex gap-3 overflow-x-auto pb-2 horizontal-scroll">
            {contacts.map((contact) => (
              <button
                key={contact.id}
                onClick={() => handleCallContact(contact)}
                className="glass-dark p-4 min-w-[160px] rounded-3xl flex flex-col items-center gap-3 text-center transition hover:bg-white/10"
              >
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${contact.color} shadow-lg`}>
                  <Phone className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{contact.name}</p>
                  <p className="text-xs text-red-200">{contact.relation}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Medical Info Card */}
        <div className="glass-dark p-5 rounded-3xl">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="font-semibold">Medical information</p>
              <p className="text-xs text-red-200">Visible to first responders</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="badge bg-blue-500/20 text-blue-200 border border-blue-500/30">
              <MessageCircle className="h-3 w-3 mr-1" />
              Deaf / Mute -- uses SignBridge
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SOSScreen;