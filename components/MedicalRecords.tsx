
import React, { useState, useRef } from 'react';
import { MedicalRecord, FamilyMember } from '../types';
import { scanMedicalRecordImage } from '../geminiService';
import { uploadToCloudinary } from '../cloudinaryService';
import { auth } from '../firebaseConfig';
import { addRecordToFirestore, deleteRecordFromFirestore } from '../firestoreService';

interface MedicalRecordsProps {
  records: MedicalRecord[];
  setRecords: React.Dispatch<React.SetStateAction<MedicalRecord[]>>;
  members: FamilyMember[];
  activeMemberId: string;
}

const MedicalRecords: React.FC<MedicalRecordsProps> = ({ records, setRecords, members, activeMemberId }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const generateId = () => `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsScanning(true);

    try {
      // Upload all
      const uploadPromises = files.map(f => uploadToCloudinary(f));
      const uploadedUrls = await Promise.all(uploadPromises);

      // Scan first
      const firstFile = files[0];
      const reader = new FileReader();

      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        try {
          const result = await scanMedicalRecordImage(base64);

          if (auth.currentUser) {
            const newRecordBase: MedicalRecord = {
              id: generateId(),
              memberId: activeMemberId === 'all' ? (members[0]?.id || 'me') : activeMemberId,
              date: result.date || new Date().toISOString().split('T')[0],
              doctorName: result.doctorName || 'Unknown Doctor',
              hospitalName: result.hospitalName || 'Unknown Hospital',
              diagnosis: result.diagnosis || 'Not specified',
              notes: result.notes || 'Not specified',
              images: uploadedUrls, // Store array
            };

            const savedRecord = await addRecordToFirestore(auth.currentUser.uid, newRecordBase);
            setRecords(prev => [savedRecord, ...prev]);
          }
        } catch (err) {
          console.error("Processing error:", err);
          alert("Failed to process medical record. Please try again.");
        } finally {
          setIsScanning(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      };
      reader.readAsDataURL(firstFile);

    } catch (err) {
      console.error("Upload start error:", err);
      setIsScanning(false);
      alert("Failed to start upload.");
    }
  };

  const deleteRecord = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this medical record?")) {
      try {
        await deleteRecordFromFirestore(id);
        setRecords(prev => prev.filter(r => r.id !== id));
        setConfirmDeleteId(null);
      } catch (e) {
        alert("Failed to delete record.");
      }
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Lightbox Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/95 backdrop-blur-sm cursor-zoom-out animate-fade-in"
          onClick={() => setZoomedImage(null)}
        >
          <div className="absolute top-6 right-6 text-white bg-white/10 p-2 rounded-full hover:bg-white/20 transition-colors">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <img
            src={zoomedImage}
            alt="Enlarged Record"
            className="max-w-[95vw] max-h-[95vh] object-contain rounded-lg shadow-2xl animate-zoom-in"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">Family Health Records</h2>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isScanning}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-lg font-semibold transition-all shadow-md"
        >
          {isScanning ? (
            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : 'Add Hospital Record(s)'}
        </button>
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleUpload} />
      </div>

      <div className="space-y-6">
        {records.map(record => {
          const owner = members.find(m => m.id === record.memberId);
          // Handle legacy vs new structure
          const mainImage = record.images?.[0] || (record as any).image;
          const extraCount = (record.images?.length || 0) - 1;

          return (
            <div key={record.id} className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-sm border border-white/50 hover:shadow-md transition-all relative overflow-hidden group">
              <div className={`h-1 bg-${owner?.color || 'indigo'}-500`}></div>
              <div className="p-6">
                <div className="flex flex-col md:flex-row justify-between mb-6 gap-4">
                  <div className="flex gap-4">
                    <div className={`w-14 h-14 bg-${owner?.color || 'indigo'}-50 rounded-xl flex items-center justify-center text-${owner?.color || 'indigo'}-600 flex-shrink-0 font-bold border`}>
                      {owner?.name?.[0] || 'Σ'}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-800">{record.hospitalName}</h3>
                      <p className="text-gray-500 font-medium">Dr. {record.doctorName} for <span className={`text-${owner?.color || 'blue'}-600`}>{owner?.name}</span></p>
                      <p className="text-sm text-indigo-600 font-bold">{record.date}</p>
                    </div>
                  </div>
                  <div className="flex gap-3 items-start">
                    {mainImage && (
                      <div className="w-full md:w-32 h-20 rounded-lg overflow-hidden border border-gray-100 cursor-zoom-in relative group/img" onClick={() => setZoomedImage(mainImage)}>
                        <img src={mainImage} alt="Report" className="w-full h-full object-cover group-hover/img:scale-110 transition-transform" />

                        {extraCount > 0 && (
                          <div className="absolute bottom-1 right-1 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                            +{extraCount}
                          </div>
                        )}

                        <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/10 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-all">
                          <div className="bg-white/30 p-1.5 rounded-full backdrop-blur-md">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    )}
                    {confirmDeleteId === record.id ? (
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => deleteRecord(record.id, e)}
                          className="text-xs bg-red-600 text-white px-3 py-1.5 rounded-lg font-bold hover:bg-red-700"
                        >
                          Delete
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(null); }}
                          className="text-xs bg-slate-200 text-slate-700 px-3 py-1.5 rounded-lg font-bold hover:bg-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(record.id); }}
                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                {record.images && record.images.length > 1 && (
                  <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                    {record.images.map((img, i) => (
                      <img
                        key={i}
                        src={img}
                        className="w-16 h-16 rounded-md object-cover border border-gray-100 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => setZoomedImage(img)}
                      />
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-100">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Diagnosis</h4>
                    <p className="text-gray-800 font-medium">{record.diagnosis}</p>
                  </div>
                  <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-100">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Notes</h4>
                    <p className="text-gray-700 text-sm whitespace-pre-line leading-relaxed">{record.notes}</p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <style>{`
        @keyframes zoomIn {
          from { transform: scale(0.9); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-zoom-in { animation: zoomIn 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default MedicalRecords;
