import React from 'react';
import {
  Hand,
  Mic,
  Landmark,
  HeartPulse,
  Siren,
  Brain,
  ChevronRight,
  Clock,
  Flame,
  User,
  Settings,
  Bell,
} from 'lucide-react';

const HomeScreen = ({ onNavigate }) => {
  const userName = 'Alex';
  const streak = 12;
  const recentActivity = [
    { id: 1, type: 'sign', text: 'Hello, how are you?', time: '2 min ago', icon: Hand },
    { id: 2, type: 'speech', text: 'Thank you very much', time: '15 min ago', icon: Mic },
    { id: 3, type: 'banking', text: 'Check my balance', time: '1 hr ago', icon: Landmark },
  ];

  const quickActions = [
    {
      id: 'sign',
      label: 'Sign Language',
      sublabel: 'Translate signs',
      icon: Hand,
      gradient: 'from-sky-500 to-blue-600',
      shadow: 'shadow-sky-500/30',
      route: 'sign',
    },
    {
      id: 'speech',
      label: 'Speech to Sign',
      sublabel: 'Voice translation',
      icon: Mic,
      gradient: 'from-violet-500 to-purple-600',
      shadow: 'shadow-violet-500/30',
      route: 'speech',
    },
    {
      id: 'banking',
      label: 'Banking',
      sublabel: 'Financial phrases',
      icon: Landmark,
      gradient: 'from-emerald-500 to-teal-600',
      shadow: 'shadow-emerald-500/30',
      route: 'banking',
    },
    {
      id: 'healthcare',
      label: 'Healthcare',
      sublabel: 'Medical help',
      icon: HeartPulse,
      gradient: 'from-rose-500 to-pink-600',
      shadow: 'shadow-rose-500/30',
      route: 'healthcare',
    },
  ];

  return (
    <div className="page-enter">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-b-[2.5rem] bg-gradient-to-br from-sky-500 via-indigo-500 to-purple-600 px-6 pb-8 pt-6 text-white shadow-glow">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/20 blur-2xl" />
          <div className="absolute -bottom-4 -left-4 h-24 w-24 rounded-full bg-cyan-300/30 blur-xl" />
        </div>

        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              <User className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm opacity-80">Good morning,</p>
              <h1 className="text-xl font-bold">{userName}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm transition hover:bg-white/25">
              <Bell className="h-5 w-5" />
            </button>
            <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur-sm transition hover:bg-white/25">
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="relative mt-6 flex items-center gap-2">
          <div className="streak-indicator bg-white/15 text-white border-white/20 backdrop-blur-sm">
            <Flame className="h-4 w-4 text-amber-300" />
            <span>{streak} day streak</span>
          </div>
        </div>
      </div>

      <div className="px-5 py-6">
        {/* SOS Emergency Button */}
        <button
          onClick={() => onNavigate('sos')}
          className="sos-button mb-6 w-full py-5 text-lg"
        >
          <Siren className="mr-2 h-6 w-6" />
          SOS Emergency
        </button>

        {/* Quick Actions Grid */}
        <div className="mb-8">
          <div className="section-header">
            <h2 className="section-title">Quick Actions</h2>
          </div>
          <div className="card-grid-2">
            {quickActions.map((action) => (
              <button
                key={action.id}
                onClick={() => onNavigate(action.route)}
                className="quick-action-card group text-left"
              >
                <div
                  className={`icon-wrapper bg-gradient-to-br ${action.gradient} ${action.shadow} shadow-lg group-hover:scale-110 transition-transform duration-300`}
                >
                  <action.icon className="h-6 w-6" />
                </div>
                <div className="text-center">
                  <p className="font-semibold text-[var(--text-primary)]">{action.label}</p>
                  <p className="text-xs text-[var(--text-tertiary)]">{action.sublabel}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* AI Assistant Shortcut */}
        <button
          onClick={() => onNavigate('ai')}
          className="mb-8 w-full glass-card p-5 flex items-center gap-4 group cursor-pointer"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-glow-purple shadow-lg group-hover:scale-110 transition-transform duration-300">
            <Brain className="h-7 w-7 text-white" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-semibold text-[var(--text-primary)]">AI Assistant</p>
            <p className="text-sm text-[var(--text-secondary)]">Get help with translations</p>
          </div>
          <ChevronRight className="h-5 w-5 text-[var(--text-tertiary)] group-hover:translate-x-1 transition-transform" />
        </button>

        {/* Recent Activity */}
        <div className="mb-6">
          <div className="section-header">
            <h2 className="section-title">Recent Activity</h2>
            <button className="section-action">See all</button>
          </div>
          <div className="flex flex-col gap-3">
            {recentActivity.map((item) => (
              <div key={item.id} className="glass-card p-4 flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-soft">
                  <item.icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-[var(--text-primary)] truncate">{item.text}</p>
                  <div className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
                    <Clock className="h-3 w-3" />
                    <span>{item.time}</span>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-[var(--text-tertiary)] flex-shrink-0" />
              </div>
            ))}
          </div>
        </div>

        {/* Learning Progress Teaser */}
        <button
          onClick={() => onNavigate('learn')}
          className="w-full glass-card p-5 flex items-center gap-4 group cursor-pointer"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 shadow-lg group-hover:scale-110 transition-transform duration-300">
            <Flame className="h-7 w-7 text-white" />
          </div>
          <div className="flex-1 text-left">
            <p className="font-semibold text-[var(--text-primary)]">Continue Learning</p>
            <div className="mt-2 progress-bar">
              <div className="progress-fill" style={{ width: '65%' }} />
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-[var(--text-tertiary)] group-hover:translate-x-1 transition-transform" />
        </button>
      </div>
    </div>
  );
};

export default HomeScreen;
