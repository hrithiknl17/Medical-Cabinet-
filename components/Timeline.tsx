
import React, { useMemo } from 'react';
import { Medicine, Prescription, MedicalRecord } from '../types';

interface TimelineProps {
  medicines: Medicine[];
  prescriptions: Prescription[];
  records: MedicalRecord[];
}

interface TimelineEvent {
  id: string;
  type: 'medicine' | 'prescription' | 'record';
  date: string;
  title: string;
  subtitle: string;
  description: string;
}

const Timeline: React.FC<TimelineProps> = ({ medicines, prescriptions, records }) => {
  const events = useMemo(() => {
    const combined: TimelineEvent[] = [
      ...medicines.map(m => ({
        id: m.id,
        type: 'medicine' as const,
        date: new Date().toISOString().split('T')[0], // Use creation date if available, fallback to today
        title: `Medicine Added: ${m.name}`,
        subtitle: `Expires on ${m.expiryDate}`,
        description: `Indicated for: ${m.indications}`
      })),
      ...prescriptions.map(p => ({
        id: p.id,
        type: 'prescription' as const,
        date: p.date,
        title: `New Prescription from Dr. ${p.doctorName}`,
        subtitle: `${p.medicines.length} Medicines prescribed`,
        description: `Medicines: ${p.medicines.map(m => m.name).join(', ')}`
      })),
      ...records.map(r => ({
        id: r.id,
        type: 'record' as const,
        date: r.date,
        title: `Visit to ${r.hospitalName}`,
        subtitle: `Diagnosis: ${r.diagnosis}`,
        description: r.notes
      }))
    ];

    return combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [medicines, prescriptions, records]);

  return (
    <div className="max-w-3xl mx-auto py-8">
      <div className="mb-10 text-center">
        <h2 className="text-3xl font-bold text-gray-800">Your Health Journey</h2>
        <p className="text-gray-500 mt-2">A chronological view of your medical history and activities.</p>
      </div>

      <div className="relative">
        <div className="absolute left-1/2 transform -translate-x-1/2 w-1 h-full bg-slate-200 rounded-full"></div>
        
        <div className="space-y-12 relative z-10">
          {events.map((event, index) => (
            <div key={`${event.type}-${event.id}`} className={`flex items-center ${index % 2 === 0 ? 'flex-row-reverse' : ''}`}>
              <div className="w-1/2 pr-8 pl-8">
                <div className={`p-6 bg-white rounded-2xl shadow-sm border transition-all hover:shadow-md ${index % 2 === 0 ? 'text-right' : 'text-left'}`}>
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">{event.date}</span>
                  <h3 className="text-lg font-bold text-gray-800 mt-1">{event.title}</h3>
                  <p className="text-sm font-semibold text-gray-600 mb-2 italic">{event.subtitle}</p>
                  <p className="text-sm text-gray-500 line-clamp-2">{event.description}</p>
                </div>
              </div>
              
              <div className="absolute left-1/2 transform -translate-x-1/2 w-10 h-10 rounded-full border-4 border-white shadow-md flex items-center justify-center bg-white">
                {event.type === 'medicine' && (
                  <div className="w-full h-full bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2" />
                    </svg>
                  </div>
                )}
                {event.type === 'prescription' && (
                  <div className="w-full h-full bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                )}
                {event.type === 'record' && (
                  <div className="w-full h-full bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="w-1/2"></div>
            </div>
          ))}
          
          {events.length === 0 && (
            <div className="text-center py-20 bg-white rounded-2xl border-2 border-dashed text-gray-400">
              No health events recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Timeline;
