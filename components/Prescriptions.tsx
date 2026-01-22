
import React, { useState, useRef } from 'react';
import { Prescription, Medicine, FamilyMember } from '../types';
import { scanPrescriptionImage } from '../geminiService';
import { uploadToCloudinary } from '../cloudinaryService';
import { auth } from '../firebaseConfig';
import { addPrescriptionToFirestore, deletePrescriptionFromFirestore } from '../firestoreService';

interface PrescriptionsProps {
  prescriptions: Prescription[];
  setPrescriptions: React.Dispatch<React.SetStateAction<Prescription[]>>;
  cabinet: Medicine[];
  members: FamilyMember[];
  activeMemberId: string;
}

const Prescriptions: React.FC<PrescriptionsProps> = ({ prescriptions, setPrescriptions, cabinet, members, activeMemberId }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const generateId = () => `pres_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsScanning(true);

    try {
      // Upload all images to Cloudinary
      const uploadPromises = files.map(file => uploadToCloudinary(file));
      const uploadedUrls = await Promise.all(uploadPromises);

      // Scan only the first image for data extraction
      const firstFile = files[0];
      const reader = new FileReader();

      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        try {
          const result = await scanPrescriptionImage(base64);

          if (auth.currentUser) {
            const newPrescriptionBase: Prescription = {
              id: generateId(), // Temporary
              memberId: activeMemberId === 'all' ? (members[0]?.id || 'me') : activeMemberId,
              date: result.date || new Date().toISOString().split('T')[0],
              doctorName: result.doctorName || 'Unknown Doctor',
              medicines: result.medicines || [],
              images: uploadedUrls, // Store array of URLs
            };

            const savedPrescription = await addPrescriptionToFirestore(auth.currentUser.uid, newPrescriptionBase);
            setPrescriptions(prev => [savedPrescription, ...prev]);
          }
        } catch (err) {
          console.error("Scan error", err);
          alert("Failed to scan prescription. Data saved with defaults.");
          // Fallback save without scan data if scan fails but upload succeeded? 
          // For now, alert is safer.
        } finally {
          setIsScanning(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      };
      reader.readAsDataURL(firstFile);

    } catch (e) {
      console.error("Upload error", e);
      setIsScanning(false);
      alert("Failed to upload images.");
    }
  };

  const deletePrescription = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this prescription record?")) {
      try {
        await deletePrescriptionFromFirestore(id);
        setPrescriptions(prev => prev.filter(p => p.id !== id));
      } catch (e) {
        alert("Failed to delete prescription.");
      }
    }
  };

  const checkInCabinet = (name: string) => {
    return cabinet.some(m => m.name.toLowerCase().includes(name.toLowerCase()));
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
            alt="Enlarged Prescription"
            className="max-w-[95vw] max-h-[95vh] object-contain rounded-lg shadow-2xl animate-zoom-in"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <div className="bg-white/80 backdrop-blur-md p-8 rounded-2xl shadow-sm border border-white/50 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-gray-800 mb-2">Prescription Analyzer</h2>
        <p className="text-gray-500 mb-6 max-w-md">Upload photos to tag them to <strong>{activeMemberId === 'all' ? 'the family' : members.find(m => m.id === activeMemberId)?.name}</strong>.</p>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isScanning}
          className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center gap-2"
        >
          {isScanning ? 'Processing...' : 'Upload Prescription(s)'}
        </button>
        <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple onChange={handleUpload} />
      </div>

      <div className="space-y-6">
        {prescriptions.map(p => {
          const owner = members.find(m => m.id === p.memberId);
          // Handle legacy 'image' field if present, or new 'images' array
          // Note: TS interface updated to 'images', so assume 'images'. If migrating, might need check.
          const mainImage = p.images?.[0] || (p as any).image;
          const extraCount = (p.images?.length || 0) - 1;

          return (
            <div key={p.id} className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-sm border border-white/50 overflow-hidden relative group">
              <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5">
                {mainImage && (
                  <div className="h-48 md:h-full bg-gray-100 border-r border-gray-100 relative cursor-zoom-in overflow-hidden group/img" onClick={() => setZoomedImage(mainImage)}>
                    <img src={mainImage} alt="Prescription" className="w-full h-full object-cover group-hover/img:scale-105 transition-transform" />

                    {extraCount > 0 && (
                      <div className="absolute bottom-2 right-2 bg-black/60 text-white text-xs font-bold px-2 py-1 rounded-md">
                        +{extraCount} more
                      </div>
                    )}

                    <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/10 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-all">
                      <div className="bg-white/20 p-2 rounded-full backdrop-blur-sm">
                        <svg className="w-10 h-10 text-white drop-shadow" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                )}
                <div className={`p-6 ${mainImage ? 'md:col-span-3 lg:col-span-4' : 'md:col-span-4 lg:col-span-5'}`}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-full bg-${owner?.color || 'gray'}-100 flex items-center justify-center text-${owner?.color || 'gray'}-600 font-bold border`}>
                        {owner?.name?.[0] || '?'}
                      </div>
                      <div>
                        <h4 className="text-xl font-bold text-gray-800">Dr. {p.doctorName}</h4>
                        <p className="text-gray-500 font-medium">Issued on {p.date} for <span className={`text-${owner?.color || 'blue'}-600`}>{owner?.name}</span></p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => deletePrescription(p.id, e)}
                      className="p-2.5 text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all rounded-lg z-10"
                      title="Delete Prescription"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>

                  {/* Multiple Images Gallery (Small) */}
                  {p.images && p.images.length > 1 && (
                    <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
                      {p.images.map((img, i) => (
                        <img
                          key={i}
                          src={img}
                          className="w-16 h-16 rounded-md object-cover border border-gray-100 cursor-pointer hover:opacity-80 transition-opacity"
                          onClick={() => setZoomedImage(img)}
                        />
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {p.medicines.map((med, idx) => {
                      const inStock = checkInCabinet(med.name);
                      return (
                        <div key={idx} className={`p-4 rounded-xl border ${inStock ? 'bg-green-50/50 border-green-100' : 'bg-orange-50/50 border-orange-100'}`}>
                          <p className="font-bold text-gray-800">{med.name}</p>
                          <p className="text-xs text-gray-500">{med.dosage}</p>
                          <p className={`text-[10px] font-bold uppercase mt-2 ${inStock ? 'text-green-700' : 'text-orange-700'}`}>
                            {inStock ? 'In Cabinet' : 'Missing'}
                          </p>
                        </div>
                      );
                    })}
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

export default Prescriptions;
