
import React, { useState } from 'react';
import { User, Medicine, MedicalRecord } from '../types';

import { View } from '../types';

interface UserProfileProps {
  user: User | null;
  medicines: Medicine[];
  records: MedicalRecord[];
  onUpdateUser?: (user: User) => void;
  setCurrentView: (view: View) => void;
}

const pharmacies = [
  {
    name: 'Netmeds',
    url: 'https://www.netmeds.com/',
    color: 'emerald',
    icon: 'M13 10V3L4 14h7v7l9-11h-7z',
    desc: 'Quick 2-day delivery across India.'
  },
  {
    name: 'Apollo Pharmacy',
    url: 'https://www.apollopharmacy.in/',
    color: 'orange',
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    desc: 'Largest pharmacy network in India.'
  },
  {
    name: 'MedPlus Mart',
    url: 'https://www.medplusmart.com/',
    color: 'red',
    icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10',
    desc: 'Great discounts on chronic medicines.'
  }
];

const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Not set'];

const UserProfile: React.FC<UserProfileProps> = ({ user, medicines, records, onUpdateUser, setCurrentView }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user?.name || '',
    phoneNumber: user?.phoneNumber || '',
    bloodGroup: user?.bloodGroup || 'Not set'
  });

  if (!user) return null;

  const handleEditClick = () => {
    setEditForm({
      name: user.name,
      phoneNumber: user.phoneNumber,
      bloodGroup: user.bloodGroup
    });
    setIsEditing(true);
  };

  const handleSave = () => {
    if (onUpdateUser) {
      onUpdateUser({
        ...user,
        name: editForm.name,
        phoneNumber: editForm.phoneNumber,
        bloodGroup: editForm.bloodGroup
      });
    }
    setIsEditing(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
        <div className="px-8 pb-8">
          <div className="relative flex justify-between items-end -mt-12 mb-6">
            <div className="w-24 h-24 bg-white rounded-full p-1 shadow-xl">
              <div className="w-full h-full bg-slate-200 rounded-full flex items-center justify-center text-4xl font-black text-slate-400 uppercase">
                {user.name[0]}
              </div>
            </div>
            <button onClick={() => setCurrentView('edit-profile')} className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-md">Edit Profile</button>
          </div>

          <div className="space-y-1">
            <h2 className="text-3xl font-black text-slate-800">{user.name}</h2>
            <p className="text-slate-500 font-medium">Verified User since March 2024</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-8">
            <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
              <span className="text-xs font-black text-blue-400 uppercase tracking-widest block mb-1">Phone Number</span>
              <p className="text-blue-700 font-black">+91 {user.phoneNumber}</p>
            </div>
            <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
              <span className="text-xs font-black text-indigo-400 uppercase tracking-widest block mb-1">Email Address</span>
              <p className="text-indigo-700 font-black">{user.email}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-1">Blood Group</span>
              <p className="text-slate-700 font-black">{user.bloodGroup}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Your Health Summary</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center">
              <span className="text-4xl font-black text-blue-600 mb-1">{medicines.length}</span>
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Medicines</span>
            </div>
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center">
              <span className="text-4xl font-black text-indigo-600 mb-1">{records.length}</span>
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Reports</span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tighter">Quick Order Medicines</h3>
          <div className="space-y-3">
            {pharmacies.map(pharmacy => (
              <a
                key={pharmacy.name}
                href={pharmacy.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:border-blue-300 hover:shadow-md transition-all group"
              >
                <div className={`w-12 h-12 bg-${pharmacy.color}-50 text-${pharmacy.color}-600 rounded-xl flex items-center justify-center`}>
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={pharmacy.icon} />
                  </svg>
                </div>
                <div className="flex-1">
                  <h4 className="font-black text-slate-800">{pharmacy.name}</h4>
                  <p className="text-xs text-slate-400 font-medium">{pharmacy.desc}</p>
                </div>
                <div className="text-slate-300 group-hover:text-blue-500 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

export default UserProfile;
