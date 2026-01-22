
import React, { useState, useEffect } from 'react';
import { View, Medicine, Prescription, MedicalRecord, ChatMessage, FamilyMember, User } from './types';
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
import { auth, updateProfile } from './firebaseConfig';
import { getMedicinesFromFirestore, getRecordsFromFirestore } from './firestoreService';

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
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    const authData = localStorage.getItem(AUTH_KEY);
    if (authData) {
      setIsLoggedIn(true);
      setCurrentUser(JSON.parse(authData));
    }

    // Listen to Auth state changes to get the real UID reliably
    const unsubscribe = auth.onAuthStateChanged(user => {
      if (user) {
        fetchFirestoreData(user.uid);
      } else {
        // Clear state on logout
        setMedicines([]);
        setRecords([]);
        setPrescriptions([]);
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
      const firestoreMedicines = await getMedicinesFromFirestore(uid);
      const firestoreRecords = await getRecordsFromFirestore(uid);
      setMedicines(firestoreMedicines);
      setRecords(firestoreRecords);
      // Prescriptions and Chat unimplemented in Firestore yet
      setPrescriptions([]);
      setChatHistory([]);
      setMembers(DEFAULT_MEMBERS); // Can also fetch members from Firestore if implemented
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
        setMedicines([]);
        setPrescriptions([]);
        setRecords([]);
        setChatHistory([]);
      });
    }
  };

  if (!isLoggedIn) {
    return <Login onLogin={handleLogin} />;
  }

  // Filtered Data based on selected member
  const filteredMeds = selectedMemberId === 'all' ? medicines : medicines.filter(m => m.memberId === selectedMemberId);
  const filteredPres = selectedMemberId === 'all' ? prescriptions : prescriptions.filter(p => p.memberId === selectedMemberId);
  const filteredRecs = selectedMemberId === 'all' ? records : records.filter(r => r.memberId === selectedMemberId);

  const handleUpdateUser = (updatedUser: User) => {
    setCurrentUser(updatedUser);
    localStorage.setItem(AUTH_KEY, JSON.stringify(updatedUser));
    // Also try to update Firebase profile if possible
    if (auth.currentUser) {
      updateProfile(auth.currentUser, { displayName: updatedUser.name }).catch(console.error);
    }
    setCurrentView('profile');
  };

  const renderView = () => {
    switch (currentView) {
      case 'cabinet':
        return <MedicineCabinet medicines={filteredMeds} setMedicines={setMedicines} members={members} activeMemberId={selectedMemberId} />;
      case 'chat':
        return <HealthAssistant medicines={filteredMeds} chatHistory={chatHistory} setChatHistory={setChatHistory} />;
      case 'prescriptions':
        return <Prescriptions prescriptions={filteredPres} setPrescriptions={setPrescriptions} cabinet={filteredMeds} members={members} activeMemberId={selectedMemberId} />;
      case 'records':
        return <MedicalRecords records={filteredRecs} setRecords={setRecords} members={members} activeMemberId={selectedMemberId} />;
      case 'timeline':
        return <Timeline medicines={filteredMeds} prescriptions={filteredPres} records={filteredRecs} />;
      case 'animator':
        return <HealthAnimator />;
      case 'family':
        return <FamilyHub members={members} setMembers={setMembers} medicines={medicines} prescriptions={prescriptions} records={records} />;
      case 'profile':
        return <UserProfile user={currentUser} medicines={medicines} records={records} setCurrentView={setCurrentView} />;
      case 'edit-profile':
        return <EditProfile user={currentUser} onUpdateUser={handleUpdateUser} onCancel={() => setCurrentView('profile')} />;
      default:
        return <MedicineCabinet medicines={filteredMeds} setMedicines={setMedicines} members={members} activeMemberId={selectedMemberId} />;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-white relative">
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden select-none">
        <img
          src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=2070"
          className="absolute top-0 left-0 w-full h-full object-cover opacity-[0.04] blur-sm"
          alt="bg-1"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 via-transparent to-indigo-50/50"></div>
      </div>

      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
      />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden z-10">
        <Header
          setIsSidebarOpen={setIsSidebarOpen}
          currentView={currentView}
          members={members}
          selectedMemberId={selectedMemberId}
          setSelectedMemberId={setSelectedMemberId}
          onLogout={handleLogout}
          setCurrentView={setCurrentView}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
          <div className="max-w-6xl mx-auto">
            {renderView()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;
