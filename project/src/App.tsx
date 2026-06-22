import { useState } from 'react';
import HomeScreen from './components/HomeScreen';
import SignPanel from './components/SignPanel';
import SpeechPanel from './components/SpeechPanel';
import BankingMode from './components/BankingMode';
import HealthcareMode from './components/HealthcareMode';
import SOSScreen from './components/SOSScreen';
import EmergencyContacts from './components/EmergencyContacts';
import SignTrainer from './components/SignTrainer';
import LearnScreen from './components/LearnScreen';
import AICopilot from './components/AICopilot';
import QRShare from './components/QRShare';
import UserProfiles from './components/UserProfiles';
import Bottomnav from './components/Bottomnav';
import { triggerEmergencyAlert } from './triggerEmergencyAlert';
import CustomSignTrainer from './components/CustomSignTrainer';
function App() {
  const [currentScreen, setCurrentScreen] = useState('home');

  const navigateTo = (screen: string) => {
    setCurrentScreen(screen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Fires the instant the Emergency gesture is detected anywhere
  // SignPanel is rendered. Captures location, speaks "I need help",
  // and sends WhatsApp alerts to every saved emergency contact --
  // all automatically, before the person has to click anything.
  // Then takes them to the SOS screen so they can see what happened
  // and access quick messages / contacts if they need more.
  const handleEmergencyDetected = () => {
    triggerEmergencyAlert({ uiLang: 'en' });
    navigateTo('sos');
  };

  const renderScreen = () => {
    switch (currentScreen) {
      case 'home':
        return <HomeScreen onNavigate={navigateTo} />;
      case 'sign':
        return <SignPanel onSOS={handleEmergencyDetected} />;
      case 'speech':
        return <SpeechPanel />;
      case 'banking':
        return <BankingMode />;
      case 'healthcare':
        return <HealthcareMode />;
      case 'sos':
        return <SOSScreen onBack={() => navigateTo('home')} onManageContacts={() => navigateTo('emergency')} />;
      case 'emergency':
        return <EmergencyContacts />;
      
      case 'learn':
        return <LearnScreen />;
      case 'ai':
        return <AICopilot />;
      case 'qr':
        return <QRShare />;
      case 'profile':
        return <UserProfiles />;
      // eslint-disable-next-line no-duplicate-case
      case 'trainer':
      return (
    <CustomSignTrainer
      onBack={() => navigateTo('home')}
      onModelReady={(data: { labels: unknown; }) => {
        console.log('Model ready!', data.labels);
      }}
    />
  );

default:
  return <HomeScreen onNavigate={navigateTo} />;
    }
  };

  // Show bottom nav on all screens except SOS
  const showBottomNav = currentScreen !== 'sos';

  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      <div className="app-container">
        {renderScreen()}
      </div>
      {showBottomNav && (
        <Bottomnav activeTab={currentScreen} onNavigate={navigateTo} />
      )}
    </div>
  );
}

export default App;