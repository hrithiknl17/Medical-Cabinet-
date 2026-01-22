
import React, { useState } from 'react';
import { View, FamilyMember } from '../types';

interface HeaderProps {
  setIsSidebarOpen: (open: boolean) => void;
  currentView: View;
  members: FamilyMember[];
  selectedMemberId: string;
  setSelectedMemberId: (id: string) => void;
  onLogout: () => void;
  setCurrentView: (view: View) => void;
}

const Header: React.FC<HeaderProps> = ({ 
  setIsSidebarOpen, 
  currentView, 
  members, 
  selectedMemberId, 
  setSelectedMemberId,
  onLogout,
  setCurrentView
}) => {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const titles: Record<View, string> = {
    cabinet: 'Medicine Cabinet',
    chat: 'Health Assistant',
    prescriptions: 'Prescription Management',
    records: 'Medical Records',
    timeline: 'Health Timeline',
    animator: 'Health Animator (Veo)',
    family: 'Family Hub',
    profile: 'My Profile',
    login: 'Login'
  };

  const activeMember = members.find(m => m.id === selectedMemberId);

  return (
    <header className="flex items-center justify-between px-6 py-4 bg-white/90 backdrop-blur-md border-b shadow-sm sticky top-0 z-20">
      <div className="flex items-center">
        <button onClick={() => setIsSidebarOpen(true)} className="text-gray-500 focus:outline-none lg:hidden">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M4 6H20M4 12H20M4 18H11" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <h1 className="ml-4 text-xl font-black text-gray-800 lg:ml-0 uppercase tracking-tighter">{titles[currentView]}</h1>
      </div>

      <div className="flex items-center gap-4">
        {currentView !== 'profile' && (
          <div className="flex items-center bg-gray-100 rounded-full px-4 py-2 border border-gray-200">
            <span className="text-[10px] font-black text-gray-400 mr-2 uppercase tracking-widest">Filter:</span>
            <select 
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="bg-transparent border-none outline-none text-xs font-black text-blue-600 cursor-pointer pr-4 uppercase tracking-tighter"
            >
              <option value="all">Everyone</option>
              {members.map(m => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        )}

        <div className="relative">
          <button 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold border-2 shadow-sm transition-all hover:scale-105 active:scale-95 ${activeMember ? `bg-${activeMember.color}-500 border-${activeMember.color}-200` : 'bg-gray-400 border-gray-200'}`}
          >
            {activeMember ? activeMember.name[0] : 'Σ'}
          </button>

          {isDropdownOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setIsDropdownOpen(false)}></div>
              <div className="absolute right-0 mt-3 w-48 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 z-40 animate-fade-in">
                <button 
                  onClick={() => { setCurrentView('profile'); setIsDropdownOpen(false); }}
                  className="w-full text-left px-4 py-3 text-sm font-black text-slate-600 hover:bg-slate-50 flex items-center gap-3"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                  My Profile
                </button>
                <div className="border-t border-slate-50 my-1"></div>
                <button 
                  onClick={() => { onLogout(); setIsDropdownOpen(false); }}
                  className="w-full text-left px-4 py-3 text-sm font-black text-red-600 hover:bg-red-50 flex items-center gap-3"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
