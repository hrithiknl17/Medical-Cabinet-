
import React, { useState } from 'react';
import { FamilyMember, Medicine, Prescription, MedicalRecord } from '../types';
import { auth } from '../firebaseConfig';
import { addMemberToFirestore, deleteMemberFromFirestore } from '../firestoreService';

interface FamilyHubProps {
  members: FamilyMember[];
  setMembers: React.Dispatch<React.SetStateAction<FamilyMember[]>>;
  medicines: Medicine[];
  prescriptions: Prescription[];
  records: MedicalRecord[];
}

const FamilyHub: React.FC<FamilyHubProps> = ({ members, setMembers, medicines, prescriptions, records }) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [formData, setFormData] = useState<Omit<FamilyMember, 'id'>>({
    name: '',
    relation: 'Family',
    color: 'blue'
  });

  const colors = ['blue', 'indigo', 'purple', 'pink', 'red', 'orange', 'green', 'teal'];

  const addMember = async () => {
    if (!formData.name) return;

    // Optimistic / Local update for ID? No, wait for Firestore ID is better or temporary ID.
    // Using simple approach: Wait for Firestore.

    if (!auth.currentUser) {
      alert("You must be logged in to add members.");
      return;
    }

    try {
      const newMemberBase: FamilyMember = {
        ...formData,
        id: `temp_${Date.now()}` // Will be overwritten
      };

      const savedMember = await addMemberToFirestore(auth.currentUser.uid, newMemberBase);
      setMembers(prev => [...prev, savedMember]);

      setIsAddModalOpen(false);
      setFormData({ name: '', relation: 'Family', color: 'blue' });
    } catch (e) {
      console.error("Error adding member:", e);
      alert("Failed to save family member.");
    }
  };

  const deleteMember = async (id: string) => {
    if (id === 'me' || members.find(m => m.id === id)?.id === 'me') { // Check if it is the 'me' profile
      alert("You cannot delete your own profile.");
      return;
    }

    if (confirm("Delete this profile? All tagged records will remain in the shared pool.")) {
      try {
        await deleteMemberFromFirestore(id);
        setMembers(prev => prev.filter(m => m.id !== id));
      } catch (e) {
        alert("Failed to delete member.");
      }
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-gray-800">Family Health Circle</h2>
          <p className="text-gray-500 mt-1">Manage profiles for everyone in your household.</p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
          </svg>
          Add Family Member
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {members.map(member => {
          const medCount = medicines.filter(m => m.memberId === member.id).length;
          const presCount = prescriptions.filter(p => p.memberId === member.id).length;
          const recCount = records.filter(r => r.memberId === member.id).length;
          const isMe = member.id === 'me' || member.name === 'Me'; // Check based on ID or name convention if ID is from Firestore

          return (
            <div key={member.id} className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-sm border border-white/50 overflow-hidden hover:shadow-lg transition-all">
              <div className={`h-2 bg-${member.color}-500`}></div>
              <div className="p-6">
                <div className="flex items-center gap-4 mb-6">
                  <div className={`w-16 h-16 rounded-full bg-${member.color}-100 text-${member.color}-600 flex items-center justify-center text-2xl font-bold border-2 border-${member.color}-200`}>
                    {member.name[0]}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-800">{member.name}</h3>
                    <p className="text-sm font-medium text-gray-500">{member.relation}</p>
                  </div>
                  {!isMe && (
                    <button onClick={() => deleteMember(member.id)} className="ml-auto text-gray-300 hover:text-red-500 transition-colors">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-3 bg-blue-50 rounded-xl">
                    <p className="text-lg font-bold text-blue-700">{medCount}</p>
                    <p className="text-[10px] font-bold text-blue-400 uppercase">Meds</p>
                  </div>
                  <div className="p-3 bg-indigo-50 rounded-xl">
                    <p className="text-lg font-bold text-indigo-700">{presCount}</p>
                    <p className="text-[10px] font-bold text-indigo-400 uppercase">Presc</p>
                  </div>
                  <div className="p-3 bg-purple-50 rounded-xl">
                    <p className="text-lg font-bold text-purple-700">{recCount}</p>
                    <p className="text-[10px] font-bold text-purple-400 uppercase">Recs</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Add Member</h2>
              <button onClick={() => setIsAddModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-1">Full Name</label>
                <input
                  type="text"
                  className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Mom"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-1">Relation</label>
                <input
                  type="text"
                  className="w-full p-3 border rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="e.g., Father, Sister, Kid"
                  value={formData.relation}
                  onChange={e => setFormData({ ...formData, relation: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-2">Profile Color</label>
                <div className="flex flex-wrap gap-2">
                  {colors.map(c => (
                    <button
                      key={c}
                      onClick={() => setFormData({ ...formData, color: c })}
                      className={`w-8 h-8 rounded-full bg-${c}-500 border-4 transition-all ${formData.color === c ? 'border-gray-800 scale-110' : 'border-transparent'}`}
                    />
                  ))}
                </div>
              </div>
              <button
                onClick={addMember}
                className="w-full bg-blue-600 text-white py-4 rounded-xl font-bold shadow-lg hover:bg-blue-700 transition-all mt-4"
              >
                Create Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FamilyHub;
