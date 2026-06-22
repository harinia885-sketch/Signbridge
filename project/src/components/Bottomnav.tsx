import React from 'react';
import {
  Home,
  Hand,
  Mic,
  BookOpen,
  User,
  Brain,
} from 'lucide-react';

const Bottomnav = ({ activeTab, onNavigate }) => {
  const navItems = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'sign', label: 'Sign', icon: Hand },
    { id: 'speech', label: 'Speech', icon: Mic },
    { id: 'trainer', label: 'Trainer', icon: Brain },
    { id: 'learn', label: 'Learn', icon: BookOpen },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => (
        <button
          key={item.id}
          onClick={() => onNavigate(item.id)}
          className={`bottom-nav-item ${activeTab === item.id ? 'active' : ''}`}
        >
          <item.icon className={`h-5 w-5 ${activeTab === item.id ? 'text-white' : ''}`} />
          <span className="text-[10px] font-medium">{item.label}</span>
        </button>
      ))}
    </nav>
  );
};

export default Bottomnav;