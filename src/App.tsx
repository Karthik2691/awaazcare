import { AppointmentSection } from './components/AppointmentSection';
import { BottomNav } from './components/BottomNav';
import { Dashboard } from './components/Dashboard';
import { HospitalFinder } from './components/HospitalFinder';
import { Navbar } from './components/Navbar';
import { RegistrationGuide } from './components/RegistrationGuide';
import { ReminderSection } from './components/ReminderSection';
import { VisitPlanner } from './components/VisitPlanner';
import { VoiceAssistant } from './components/VoiceAssistant';
import { useApp } from './context/AppContext';

export default function App() {
  const { view, t } = useApp();

  return (
    <div className="min-h-screen bg-[#f7fbfa]">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:pb-12">
        {view === 'dashboard' && <Dashboard />}
        <div className={view === 'voice' ? undefined : 'hidden'} aria-hidden={view !== 'voice'}>
          <VoiceAssistant />
        </div>
        {view === 'hospitals' && <HospitalFinder />}
        {view === 'guide' && <RegistrationGuide />}
        {view === 'appointments' && <AppointmentSection />}
        {view === 'reminders' && <ReminderSection />}
        {view === 'prep' && <VisitPlanner mode="prep" />}
        {view === 'summary' && <VisitPlanner mode="summary" />}
      </main>
      <BottomNav />
      <footer className="hidden border-t border-teal-100 bg-white px-6 py-4 text-center text-xs text-slate-500 lg:block">
        {t.disclaimer}
      </footer>
    </div>
  );
}
