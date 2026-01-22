
import React, { useState } from 'react';
import { DosageSchedule, FamilyMember, Medicine } from '../types';
import { auth } from '../firebaseConfig';
import { addScheduleToFirestore, deleteScheduleFromFirestore } from '../firestoreService';

interface DosageScheduleProps {
    schedules: DosageSchedule[];
    setSchedules: React.Dispatch<React.SetStateAction<DosageSchedule[]>>;
    members: FamilyMember[];
    medicines: Medicine[];
}

const DosageScheduleView: React.FC<DosageScheduleProps> = ({ schedules, setSchedules, members, medicines }) => {
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [formData, setFormData] = useState<Partial<DosageSchedule>>({
        memberId: members[0]?.id || 'me',
        medicineId: '',
        time: '08:00',
        dosage: '1 tablet',
        active: true,
        days: ['Daily']
    });

    const sortedSchedules = [...schedules].sort((a, b) => a.time.localeCompare(b.time));

    const handleAdd = async () => {
        if (!formData.memberId || !formData.medicineId || !formData.time) return;

        if (!auth.currentUser) return;

        const selectedMed = medicines.find(m => m.id === formData.medicineId);
        if (!selectedMed) return;

        const newSchedule: DosageSchedule = {
            id: `sch_${Date.now()}`, // temp
            memberId: formData.memberId,
            medicineId: formData.medicineId,
            medicineName: selectedMed.name,
            time: formData.time!,
            dosage: formData.dosage || '1 tablet',
            days: formData.days || ['Daily'],
            active: true
        };

        try {
            const saved = await addScheduleToFirestore(auth.currentUser.uid, newSchedule);
            setSchedules(prev => [...prev, saved]);
            setIsAddModalOpen(false);
            setFormData({
                memberId: members[0]?.id || 'me',
                medicineId: '',
                time: '08:00',
                dosage: '1 tablet',
                active: true,
                days: ['Daily']
            });
        } catch (e) {
            alert("Failed to save schedule.");
        }
    };

    const handleDelete = async (id: string) => {
        if (confirm("Remove this reminder?")) {
            try {
                await deleteScheduleFromFirestore(id);
                setSchedules(prev => prev.filter(s => s.id !== id));
            } catch (e) {
                alert("Failed to delete.");
            }
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div>
                    <h2 className="text-2xl font-black text-slate-800">Daily Pill Schedule</h2>
                    <p className="text-slate-500 font-medium">Keep your family on track with medication.</p>
                </div>
                <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center gap-2"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Add Reminder
                </button>
            </div>

            <div className="grid gap-4">
                {sortedSchedules.map(schedule => {
                    const owner = members.find(m => m.id === schedule.memberId);
                    return (
                        <div key={schedule.id} className="flex items-center gap-4 bg-white/90 p-4 rounded-xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
                            <div className="w-20 h-20 flex flex-col items-center justify-center bg-blue-50 rounded-xl border border-blue-100 flex-shrink-0">
                                <span className="text-2xl font-black text-blue-600">{schedule.time}</span>
                                <span className="text-[10px] font-bold text-blue-400 uppercase tracking-wider">Time</span>
                            </div>

                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-black bg-${owner?.color || 'gray'}-100 text-${owner?.color || 'gray'}-600`}>
                                        {owner?.name}
                                    </span>
                                    <h3 className="text-lg font-bold text-slate-800">{schedule.medicineName}</h3>
                                </div>
                                <p className="text-sm font-medium text-slate-500">
                                    Take <span className="text-slate-800 font-bold">{schedule.dosage}</span> • {schedule.days.join(', ')}
                                </p>
                            </div>

                            <button
                                onClick={() => handleDelete(schedule.id)}
                                className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                            </button>
                        </div>
                    );
                })}

                {sortedSchedules.length === 0 && (
                    <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                        <p className="text-slate-400 font-bold">No reminders set. Add one to get started!</p>
                    </div>
                )}
            </div>

            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-zoom-in">
                        <div className="p-6 border-b flex justify-between items-center bg-slate-50">
                            <h3 className="text-lg font-black text-slate-800">New Reminder</h3>
                            <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">Who?</label>
                                <select
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                                    value={formData.memberId}
                                    onChange={e => setFormData({ ...formData, memberId: e.target.value })}
                                >
                                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">What?</label>
                                <select
                                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                                    value={formData.medicineId}
                                    onChange={e => setFormData({ ...formData, medicineId: e.target.value })}
                                >
                                    <option value="">Select Medicine</option>
                                    {medicines.map(m => <option key={m.id} value={m.id}>{m.name} ({m.quantity} {m.unit})</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">When?</label>
                                    <input
                                        type="time"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                                        value={formData.time}
                                        onChange={e => setFormData({ ...formData, time: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-1">How Much?</label>
                                    <input
                                        type="text"
                                        className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                                        placeholder="1 Tablet"
                                        value={formData.dosage}
                                        onChange={e => setFormData({ ...formData, dosage: e.target.value })}
                                    />
                                </div>
                            </div>
                            <button
                                onClick={handleAdd}
                                disabled={!formData.medicineId}
                                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white py-4 rounded-xl font-bold shadow-lg transition-all mt-4"
                            >
                                Set Reminder
                            </button>
                        </div>
                    </div>
                </div>
            )}
            <style>{`
        @keyframes zoomIn {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        .animate-zoom-in { animation: zoomIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>
        </div>
    );
};

export default DosageScheduleView;
