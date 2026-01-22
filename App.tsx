
import React, { useState, useEffect } from 'react';
import { View, Medicine, Prescription, MedicalRecord, ChatMessage, FamilyMember, User, DosageSchedule } from './types';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import MedicineCabinet from './components/MedicineCabinet';
import HealthAssistant from './components/HealthAssistant';
import Prescriptions from './components/Prescriptions';
import MedicalRecords from './components/MedicalRecords';
import Timeline from './components/Timeline';
import HealthAnimator from './components/HealthAnimator';
import FamilyHub from './components/FamilyHub';
import Login from './components/Login';
import UserProfile from './components/UserProfile';
import EditProfile from './components/EditProfile';
import DosageScheduleView from './components/DosageSchedule';
import { auth, updateProfile } from './firebaseConfig';
import {
  getMedicinesFromFirestore,
  getRecordsFromFirestore,
  getPrescriptionsFromFirestore,
  getMembersFromFirestore,
  getSchedulesFromFirestore,
  addMemberToFirestore
} from './firestoreService';

const STORAGE_KEY = 'healtrack_data_v2';
const AUTH_KEY = 'healtrack_auth';

const DEFAULT_MEMBERS: FamilyMember[] = [
  { id: 'me', name: 'Me', relation: 'Self', color: 'blue' }
];

const App: React.FC = () => {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<View>('cabinet');
  const [members, setMembers] = useState<FamilyMember[]>(DEFAULT_MEMBERS);
  const [selectedMemberId, setSelectedMemberId] = useState<string>('all');

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [schedules, setSchedules] = useState<DosageSchedule[]>([]);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const authData = localStorage.getItem(AUTH_KEY);
    if (authData) {
      setIsLoggedIn(true);
      setCurrentUser(JSON.parse(authData));
    }

    const unsubscribe = auth.onAuthStateChanged(user => {
      if (user) {
        fetchFirestoreData(user.uid);
      } else {
        setMedicines([]);
        setRecords([]);
        setPrescriptions([]);
        setSchedules([]);
        setChatHistory([]);
        setIsLoggedIn(false);
        setCurrentUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchFirestoreData = async (uid: string) => {
    if (!uid) return;
    try {
      const [
        firestoreMedicines,
        firestoreRecords,
        firestorePrescriptions,
        firestoreMembers,
        firestoreSchedules
      ] = await Promise.all([
        getMedicinesFromFirestore(uid),
        getRecordsFromFirestore(uid),
        getPrescriptionsFromFirestore(uid),
        getMembersFromFirestore(uid),
        getSchedulesFromFirestore(uid)
      ]);

      setMedicines(firestoreMedicines);
      setRecords(firestoreRecords);
      setPrescriptions(firestorePrescriptions);
      setSchedules(firestoreSchedules);

      if (firestoreMembers.length === 0) {
        const me = DEFAULT_MEMBERS[0];
        await addMemberToFirestore(uid, me);
        setMembers([me]);
      } else {
        setMembers(firestoreMembers);
      }

      setChatHistory([]);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleLogin = (user: User) => {
    setIsLoggedIn(true);
    setCurrentUser(user);
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    if (auth.currentUser?.uid) {
      fetchFirestoreData(auth.currentUser.uid);
    }
    setCurrentView('cabinet');
  };

  const handleLogout = () => {
    if (confirm("Are you sure you want to logout?")) {
      auth.signOut().then(() => {
        setIsLoggedIn(false);
        setCurrentUser(null);
        localStorage.removeItem(AUTH_KEY);
      });
    }
  };

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  // Helper to filter data by activeMemberId
  const getFilteredData = () => {
    if (selectedMemberId === 'all') {
      return {
        filteredMeds: medicines,
        filteredPres: prescriptions,
        filteredRecs: records
      };
    }
    return {
      filteredMeds: medicines.filter(m => m.memberId === selectedMemberId),
      filteredPres: prescriptions.filter(p => p.memberId === selectedMemberId),
      filteredRecs: records.filter(r => r.memberId === selectedMemberId)
    };
  };

  const { filteredMeds, filteredPres, filteredRecs } = getFilteredData();

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <Header
          user={currentUser}
          onLogout={handleLogout}
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          members={members}
          activeMemberId={selectedMemberId}
          setActiveMemberId={setSelectedMemberId}
        />

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 scroll-smooth">
          <div className="max-w-7xl mx-auto">
            {currentView === 'cabinet' && (
              <MedicineCabinet
                medicines={filteredMeds}
                setMedicines={setMedicines}
                members={members}
                activeMemberId={selectedMemberId}
              />
            )}
            {currentView === 'chat' && (
              <HealthAssistant
                chatHistory={chatHistory}
                setChatHistory={setChatHistory}
                medicines={medicines}
              />
            )}
            {currentView === 'prescriptions' && (
              <Prescriptions
                prescriptions={filteredPres}
                setPrescriptions={setPrescriptions}
                cabinet={medicines}
                members={members}
                activeMemberId={selectedMemberId}
              />
            )}
            {currentView === 'records' && (
              <MedicalRecords
                records={filteredRecs}
                setRecords={setRecords}
                members={members}
                activeMemberId={selectedMemberId}
              />
            )}
            {currentView === 'timeline' && (
              <Timeline medicines={filteredMeds} prescriptions={filteredPres} records={filteredRecs} />
            )}
            {currentView === 'animator' && (
              <HealthAnimator />
            )}
            {currentView === 'family' && (
              <FamilyHub
                members={members}
                setMembers={setMembers}
                medicines={medicines}
                prescriptions={prescriptions}
                records={records}
              />
            )}
            {currentView === 'profile' && (
              <UserProfile
                user={currentUser}
                members={members}
                medicines={medicines}
                prescriptions={prescriptions}
                records={records}
              />
            )}
            {currentView === 'edit-profile' && (
              <EditProfile
                user={currentUser}
                onUpdate={(u) => { setCurrentUser(u); localStorage.setItem(AUTH_KEY, JSON.stringify(u)); setCurrentView('profile'); }}
                onCancel={() => setCurrentView('profile')}
              />
            )}
            {currentView === 'schedule' && (
              <DosageScheduleView
                schedules={schedules}
                setSchedules={setSchedules}
                members={members}
                medicines={medicines}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
