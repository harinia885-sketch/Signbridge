import React, { useState } from 'react';
import {
  HeartPulse,
  Thermometer,
  Pill,
  Stethoscope,
  Activity,
  Brain,
  Bone,
  Eye,
  Ear,
  ChevronRight,
  Phone,
  MapPin,
  Clock,
  Siren,
  UserRound,
} from 'lucide-react';

const HealthcareMode = () => {
  const [selectedSymptom, setSelectedSymptom] = useState(null);
  // NEW: tracks which symptom-specific advice panel to show below the
  // symptom buttons, so selecting a symptom now visibly does something.
  const [symptomNote, setSymptomNote] = useState(null);

  const symptoms = [
    { id: 'fever', label: 'Fever', icon: Thermometer, color: 'from-red-500 to-rose-600', note: 'Telling a doctor: "I have a fever" — they may ask how many days and your temperature.' },
    { id: 'pain', label: 'Pain', icon: Activity, color: 'from-orange-500 to-amber-600', note: 'Telling a doctor: "I am in pain" — try to point to where it hurts.' },
    { id: 'headache', label: 'Headache', icon: Brain, color: 'from-violet-500 to-purple-600', note: 'Telling a doctor: "I have a headache" — mention how long it has lasted.' },
    { id: 'fracture', label: 'Fracture', icon: Bone, color: 'from-slate-500 to-gray-600', note: 'Telling a doctor: "I think something is broken" — avoid moving the area.' },
    { id: 'vision', label: 'Vision', icon: Eye, color: 'from-sky-500 to-blue-600', note: 'Telling a doctor: "My vision is affected" — note if it is blurry, one eye, or sudden.' },
    { id: 'hearing', label: 'Hearing', icon: Ear, color: 'from-teal-500 to-emerald-600', note: 'Telling a doctor: "I am having trouble hearing" — mention one or both ears.' },
    { id: 'medication', label: 'Medication', icon: Pill, color: 'from-cyan-500 to-sky-600', note: 'Telling a doctor: "I need my medication" — have your prescription ready if possible.' },
    { id: 'checkup', label: 'Check-up', icon: Stethoscope, color: 'from-green-500 to-emerald-600', note: 'Telling a doctor: "I am here for a check-up" — routine visit, no urgent symptoms.' },
  ];

  // NEW: each emergency card now has a concrete action so clicking it does
  // something real instead of being a static button.
  const emergencyCards = [
    {
      id: 1,
      title: 'Call Ambulance',
      subtitle: 'Emergency medical help',
      icon: Siren,
      color: 'from-red-500 to-rose-600',
      action: 'call',
      phone: '108', // India's national ambulance number
    },
    {
      id: 2,
      title: 'Find Hospital',
      subtitle: 'Nearest medical center',
      icon: MapPin,
      color: 'from-sky-500 to-blue-600',
      action: 'navigate',
    },
    {
      id: 3,
      title: 'Doctor on Call',
      subtitle: '24/7 telemedicine',
      icon: Phone,
      color: 'from-violet-500 to-purple-600',
      action: 'call',
      phone: '+911234567890',
    },
  ];

  const doctors = [
    {
      id: 1,
      name: 'Dr. Sarah Chen',
      specialty: 'General Physician',
      status: 'Available',
      waitTime: '5 min',
      icon: UserRound,
      color: 'from-teal-500 to-emerald-600',
      phone: '+911234567890',
    },
    {
      id: 2,
      name: 'Dr. Michael Ross',
      specialty: 'Cardiologist',
      status: 'In Session',
      waitTime: '25 min',
      icon: UserRound,
      color: 'from-sky-500 to-blue-600',
      phone: '+911234567891',
    },
  ];

  // 1. Phone call buttons -- open the device dialer with tel:
  const callNumber = (phone) => {
    window.location.href = `tel:${phone}`;
  };

  // 2. Quick symptoms -- toggle selection and show a short note
  const handleSymptomClick = (symptom) => {
    if (selectedSymptom === symptom.id) {
      setSelectedSymptom(null);
      setSymptomNote(null);
    } else {
      setSelectedSymptom(symptom.id);
      setSymptomNote(symptom.note);
    }
  };

  // 3. "See all" doctors -- for now, a simple alert placeholder since
  // there's no dedicated doctors-list screen/route yet.
  const handleSeeAllDoctors = () => {
    window.alert('Full doctors directory coming soon — for now, the doctors shown here are the available ones.');
  };

  // 4. Emergency cards -- call or open a maps search depending on action
  const handleEmergencyCard = (card) => {
    if (card.action === 'call' && card.phone) {
      callNumber(card.phone);
    } else if (card.action === 'navigate') {
      // Opens Google Maps search for nearby hospitals in a new tab.
      window.open('https://www.google.com/maps/search/hospital+near+me', '_blank');
    }
  };

  // 5. Common phrases -- speak the phrase aloud via the browser's built-in
  // text-to-speech, so tapping a phrase actually communicates it.
  const speakPhrase = (phrase) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(phrase);
    utter.lang = 'en-IN';
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="page-enter px-5 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Healthcare Mode</h1>
          <p className="text-sm text-[var(--text-secondary)]">Medical communication support</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-soft">
          <HeartPulse className="h-6 w-6" />
        </div>
      </div>

      {/* Emergency Cards */}
      <div className="mb-8">
        <div className="section-header">
          <h2 className="section-title">Emergency</h2>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 horizontal-scroll">
          {emergencyCards.map((card) => (
            <button
              key={card.id}
              onClick={() => handleEmergencyCard(card)}
              className="glass-card p-5 min-w-[200px] flex flex-col items-center gap-3 text-center group cursor-pointer"
            >
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${card.color} text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                <card.icon className="h-7 w-7" />
              </div>
              <div>
                <p className="font-semibold text-[var(--text-primary)]">{card.title}</p>
                <p className="text-xs text-[var(--text-secondary)]">{card.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Symptom Quick Buttons */}
      <div className="mb-8">
        <div className="section-header">
          <h2 className="section-title">Quick Symptoms</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {symptoms.map((symptom) => (
            <button
              key={symptom.id}
              onClick={() => handleSymptomClick(symptom)}
              className={`symptom-button flex items-center gap-2 ${
                selectedSymptom === symptom.id
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 text-white border-transparent'
                  : ''
              }`}
            >
              <symptom.icon className="h-4 w-4" />
              {symptom.label}
            </button>
          ))}
        </div>
        {symptomNote && (
          <div className="mt-3 rounded-xl bg-sky-50 border border-sky-200 p-3 text-sm text-sky-800">
            {symptomNote}
          </div>
        )}
      </div>

      {/* Doctor Interaction */}
      <div className="mb-8">
        <div className="section-header">
          <h2 className="section-title">Available Doctors</h2>
          <button onClick={handleSeeAllDoctors} className="section-action">See all</button>
        </div>
        <div className="flex flex-col gap-4">
          {doctors.map((doctor) => (
            <div key={doctor.id} className="doctor-card">
              <div className={`doctor-avatar bg-gradient-to-br ${doctor.color}`}>
                <doctor.icon className="h-8 w-8" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[var(--text-primary)]">{doctor.name}</p>
                <p className="text-sm text-[var(--text-secondary)]">{doctor.specialty}</p>
                <div className="mt-1 flex items-center gap-2">
                  <span className={`badge ${doctor.status === 'Available' ? 'badge-success' : 'bg-amber-100 text-amber-800'}`}>
                    {doctor.status}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
                    <Clock className="h-3 w-3" />
                    {doctor.waitTime}
                  </span>
                </div>
              </div>
              <button
                onClick={() => callNumber(doctor.phone)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-soft"
              >
                <Phone className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Medical Phrases */}
      <div>
        <div className="section-header">
          <h2 className="section-title">Common Phrases</h2>
        </div>
        <div className="flex flex-col gap-3">
          {[
            'I have a prescription to fill',
            'I need to schedule a follow-up',
            'What are the side effects?',
            'I am allergic to penicillin',
          ].map((phrase, i) => (
            <button key={i} onClick={() => speakPhrase(phrase)} className="category-card group text-left">
              <div className="category-icon bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-soft">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-[var(--text-primary)]">{phrase}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-[var(--text-tertiary)] group-hover:translate-x-1 transition-transform" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HealthcareMode;