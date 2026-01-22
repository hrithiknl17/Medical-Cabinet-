
import React, { useState, useRef, useMemo } from 'react';
import { Medicine, ExpiryStatus, SortOption, FamilyMember } from '../types';
import { scanMedicineImage } from '../geminiService';
import { uploadToCloudinary } from '../cloudinaryService';
import { auth } from '../firebaseConfig';
import { addMedicineToFirestore, deleteMedicineFromFirestore, updateMedicineInFirestore } from '../firestoreService';

interface MedicineCabinetProps {
  medicines: Medicine[];
  setMedicines: React.Dispatch<React.SetStateAction<Medicine[]>>;
  members: FamilyMember[];
  activeMemberId: string;
}

const MedicineCabinet: React.FC<MedicineCabinetProps> = ({ medicines, setMedicines, members, activeMemberId }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('expiry');
  const [isScanning, setIsScanning] = useState(false);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const manualPhotoRef = useRef<HTMLInputElement>(null);

  // Manual Form State
  const [manualFormData, setManualFormData] = useState<Omit<Medicine, 'id'>>({
    memberId: activeMemberId === 'all' ? (members[0]?.id || 'me') : activeMemberId,
    name: '',
    expiryDate: '',
    indications: '',
    dosage: '',
    category: 'General',
    quantity: 1,
    unit: 'tablets',
    image: '',
  });

  const getExpiryStatus = (dateStr: string): ExpiryStatus => {
    const today = new Date();
    const expiry = new Date(dateStr);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return ExpiryStatus.EXPIRED;
    if (diffDays <= 30) return ExpiryStatus.EXPIRING_SOON;
    return ExpiryStatus.VALID;
  };

  const getStatusColor = (status: ExpiryStatus) => {
    switch (status) {
      case ExpiryStatus.EXPIRED: return 'bg-red-100 text-red-800 border-red-200';
      case ExpiryStatus.EXPIRING_SOON: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case ExpiryStatus.VALID: return 'bg-green-100 text-green-800 border-green-200';
    }
  };

  const generateId = () => `med_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsScanning(true);

    try {
      // Upload to Cloudinary
      const uploadPromise = uploadToCloudinary(file);

      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = (reader.result as string).split(',')[1];
        try {
          // Wait for both upload and Gemini analysis
          const [imageUrl, result] = await Promise.all([
            uploadPromise,
            scanMedicineImage(base64String)
          ]);

          if (result.name && auth.currentUser) {
            const newMedBase: Medicine = {
              id: generateId(), // Temporary ID, will be replaced by Firestore
              memberId: activeMemberId === 'all' ? (members[0]?.id || 'me') : activeMemberId,
              name: result.name || 'Unknown Medicine',
              expiryDate: result.expiryDate || new Date().toISOString().split('T')[0],
              indications: result.indications || 'Not specified',
              dosage: result.dosage || 'Not specified',
              category: result.category || 'General',
              quantity: result.quantity || 10,
              unit: result.unit || 'units',
              image: imageUrl, // Use Cloudinary URL
            };

            // Save to Firestore
            const savedMed = await addMedicineToFirestore(auth.currentUser.uid, newMedBase);
            setMedicines(prev => [savedMed, ...prev]);
          }
        } catch (error) {
          console.error("Scanning error:", error);
          alert("Failed to scan medicine. Please try again.");
        } finally {
          setIsScanning(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Upload error:", error);
      setIsScanning(false);
      alert("Failed to start upload.");
    }
  };

  const handleManualPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 1. Show local preview immediately
      const reader = new FileReader();
      reader.onloadend = () => {
        setManualFormData(prev => ({ ...prev, image: reader.result as string }));
      };
      reader.readAsDataURL(file);

      // 2. Upload to Cloudinary
      try {
        const url = await uploadToCloudinary(file);
        setManualFormData(prev => ({ ...prev, image: url }));
      } catch (error) {
        alert("Failed to upload image. Please try again.");
      }
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualFormData.name || !manualFormData.expiryDate) {
      alert("Please fill in at least the name and expiry date.");
      return;
    }

    if (!auth.currentUser) return;

    try {
      const newMedBase: Medicine = {
        ...manualFormData,
        id: generateId(),
      };

      const savedMed = await addMedicineToFirestore(auth.currentUser.uid, newMedBase);
      setMedicines(prev => [savedMed, ...prev]);

      setIsManualModalOpen(false);
      setManualFormData({
        memberId: activeMemberId === 'all' ? (members[0]?.id || 'me') : activeMemberId,
        name: '',
        expiryDate: '',
        indications: '',
        dosage: '',
        category: 'General',
        quantity: 1,
        unit: 'tablets',
        image: '',
      });
    } catch (e) {
      alert("Failed to save medicine.");
    }
  };

  const executeDelete = async (id: string) => {
    try {
      await deleteMedicineFromFirestore(id);
      setMedicines(prev => prev.filter(m => m.id !== id));
      setConfirmDeleteId(null);
    } catch (e) {
      alert("Failed to delete medicine.");
    }
  };

  const updateQuantity = async (id: string, delta: number) => {
    const med = medicines.find(m => m.id === id);
    if (!med) return;

    const newQuantity = Math.max(0, (med.quantity || 0) + delta);

    // Optimistic update
    setMedicines(prev => prev.map(m => {
      if (m.id === id) {
        return { ...m, quantity: newQuantity };
      }
      return m;
    }));

    // Update Firestore
    try {
      await updateMedicineInFirestore(id, { quantity: newQuantity });
    } catch (e) {
      console.error("Failed to update quantity remotely");
      // Revert if failed? For now, we accept potential skew or handle error silently.
    }
  };

  const filteredAndSortedMedicines = useMemo(() => {
    let filtered = medicines.filter(m =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.indications.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.category && m.category.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'expiry':
          return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
        case 'name':
          return a.name.localeCompare(b.name);
        case 'category':
          return (a.category || '').localeCompare(b.category || '');
        case 'stock':
          return (b.quantity || 0) - (a.quantity || 0);
        default:
          return 0;
      }
    });
  }, [medicines, searchTerm, sortBy]);

  return (
    <div className="space-y-6">
      {/* High Fidelity Lightbox Modal */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/95 backdrop-blur-md cursor-zoom-out animate-fade-in"
          onClick={() => setZoomedImage(null)}
        >
          <div className="absolute top-6 right-6 text-white bg-white/10 p-3 rounded-full hover:bg-white/20 transition-all">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <img
            src={zoomedImage}
            alt="Enlarged Medical Data"
            className="max-w-full max-h-full object-contain rounded-lg shadow-[0_0_50px_rgba(0,0,0,0.5)] animate-zoom-in"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-4 bg-white/80 backdrop-blur-md p-4 rounded-xl shadow-sm border border-white/50 items-center">
        <div className="relative flex-1 w-full">
          <input
            type="text"
            placeholder="Search by name, symptoms, or category..."
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white/50"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <svg className="absolute left-3 top-3 h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <label className="text-xs font-bold text-gray-400 uppercase tracking-tighter whitespace-nowrap">Sort:</label>
          <select
            className="w-full md:w-40 bg-white/50 border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
          >
            <option value="expiry">Expiry Date</option>
            <option value="name">Medicine Name</option>
            <option value="category">Category</option>
            <option value="stock">Stock Level</option>
          </select>
        </div>

        <div className="flex gap-2 w-full md:w-auto">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isScanning}
            className="flex-1 md:w-32 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-bold transition-all shadow-md disabled:bg-blue-300"
          >
            {isScanning ? (
              <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              </svg>
            )}
            {isScanning ? 'Scanning...' : 'Scan'}
          </button>
          <button
            type="button"
            onClick={() => setIsManualModalOpen(true)}
            className="flex-1 md:w-32 flex items-center justify-center gap-2 bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 px-4 py-2.5 rounded-lg font-bold transition-all"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            Manual
          </button>
          <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
        </div>
      </div>

      {isManualModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
            <div className="p-6 border-b sticky top-0 bg-white z-10 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Add Medicine Manually</h2>
              <button type="button" onClick={() => setIsManualModalOpen(false)} className="text-gray-400 hover:text-gray-600 p-2">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleManualSubmit} className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest block">Product Photo (Optional)</label>
                <div
                  onClick={() => manualPhotoRef.current?.click()}
                  className="w-full h-48 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors overflow-hidden bg-slate-50/50"
                >
                  {manualFormData.image ? (
                    <img src={manualFormData.image} alt="Manual Medicine" className="w-full h-full object-cover" />
                  ) : (
                    <>
                      <svg className="w-12 h-12 text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      </svg>
                      <span className="text-sm text-gray-400 font-medium">Click to upload medicine photo</span>
                    </>
                  )}
                </div>
                <input type="file" ref={manualPhotoRef} className="hidden" accept="image/*" onChange={handleManualPhotoUpload} />
                {manualFormData.image && (
                  <button type="button" onClick={() => setManualFormData(prev => ({ ...prev, image: '' }))} className="text-xs font-bold text-red-500 hover:underline">Remove Photo</button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Assign to Profile</label>
                  <select
                    className="w-full px-3 py-2 border rounded-lg outline-none bg-white focus:ring-2 focus:ring-blue-500"
                    value={manualFormData.memberId}
                    onChange={(e) => setManualFormData({ ...manualFormData, memberId: e.target.value })}
                  >
                    {members.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Medicine Name</label>
                  <input required type="text" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g., Paracetamol" value={manualFormData.name} onChange={(e) => setManualFormData({ ...manualFormData, name: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Category</label>
                  <input type="text" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" placeholder="e.g., Painkiller" value={manualFormData.category} onChange={(e) => setManualFormData({ ...manualFormData, category: e.target.value })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Expiry Date</label>
                  <input required type="date" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" value={manualFormData.expiryDate} onChange={(e) => setManualFormData({ ...manualFormData, expiryDate: e.target.value })} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Quantity</label>
                  <input type="number" min="0" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" value={manualFormData.quantity} onChange={(e) => setManualFormData({ ...manualFormData, quantity: parseInt(e.target.value) || 0 })} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Unit</label>
                  <input type="text" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" placeholder="tablets" value={manualFormData.unit} onChange={(e) => setManualFormData({ ...manualFormData, unit: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Indications</label>
                <textarea className="w-full px-3 py-2 border rounded-lg outline-none h-20 focus:ring-2 focus:ring-blue-500" placeholder="Fever, Headache, Pain" value={manualFormData.indications} onChange={(e) => setManualFormData({ ...manualFormData, indications: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">Dosage Info</label>
                <textarea className="w-full px-3 py-2 border rounded-lg outline-none h-20 focus:ring-2 focus:ring-blue-500" placeholder="1 tablet after meals" value={manualFormData.dosage} onChange={(e) => setManualFormData({ ...manualFormData, dosage: e.target.value })} />
              </div>
              <div className="pt-4 flex gap-3 sticky bottom-0 bg-white pb-2">
                <button type="button" onClick={() => setIsManualModalOpen(false)} className="flex-1 px-4 py-3 border border-gray-300 rounded-xl font-bold text-gray-600 hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" className="flex-[2] px-4 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-md transition-colors">Add to Cabinet</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAndSortedMedicines.map(medicine => {
          const status = getExpiryStatus(medicine.expiryDate);
          const isLowStock = (medicine.quantity || 0) < 5;
          const owner = members.find(m => m.id === medicine.memberId);
          const isConfirming = confirmDeleteId === medicine.id;

          return (
            <div key={medicine.id} className="bg-white/95 backdrop-blur-sm rounded-xl shadow-sm border border-white/50 overflow-hidden flex flex-col hover:shadow-lg transition-all group relative">
              <div
                className="h-44 w-full overflow-hidden bg-gray-100 relative cursor-zoom-in group/img"
                onClick={() => medicine.image && setZoomedImage(medicine.image)}
              >
                {medicine.image ? (
                  <>
                    <img src={medicine.image} alt={medicine.name} className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-500" />
                    <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/20 flex items-center justify-center opacity-0 group-hover/img:opacity-100 transition-all">
                      <div className="bg-white/20 p-3 rounded-full backdrop-blur-md border border-white/30">
                        <svg className="w-8 h-8 text-white drop-shadow-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
                        </svg>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-100">
                    <svg className="w-16 h-16 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                    </svg>
                  </div>
                )}
                <div className="absolute top-3 left-3 pointer-events-none">
                  <div className={`px-3 py-1 bg-${owner?.color || 'gray'}-500 text-white text-[10px] font-bold uppercase rounded-full shadow-lg border border-${owner?.color || 'gray'}-200/50`}>
                    {owner?.name || 'Shared'}
                  </div>
                </div>
                <div className="absolute top-3 right-3 pointer-events-none">
                  {medicine.category && (
                    <span className="px-2.5 py-1 bg-white/95 text-blue-600 text-[10px] font-black uppercase rounded-md shadow-md border border-blue-100">
                      {medicine.category}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-xl font-black text-gray-800 line-clamp-1 flex-1 leading-none pt-1">{medicine.name}</h3>
                  <div className="flex-shrink-0 ml-4 relative">
                    {isConfirming ? (
                      <div className="flex gap-1 animate-fade-in">
                        <button
                          type="button"
                          onClick={() => executeDelete(medicine.id)}
                          className="bg-red-500 text-white text-[10px] font-bold px-2 py-1 rounded hover:bg-red-600"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-1 rounded hover:bg-gray-200"
                        >
                          X
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(medicine.id); }}
                        className="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg border border-red-100 transition-all z-20 group/del"
                        title="Delete Medicine"
                      >
                        <svg className="w-5 h-5 group-hover/del:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  <span className={`inline-block px-2.5 py-1 text-[10px] font-black uppercase rounded-md border shadow-sm ${getStatusColor(status)}`}>
                    EXP: {medicine.expiryDate}
                  </span>
                  {isLowStock && (
                    <span className="inline-block px-2.5 py-1 text-[10px] font-black uppercase rounded-md border bg-orange-100 text-orange-800 border-orange-200 shadow-sm animate-pulse">
                      LOW STOCK
                    </span>
                  )}
                </div>

                <div className="space-y-3 text-sm flex-1">
                  <div className="leading-tight">
                    <span className="text-[10px] uppercase font-black text-gray-400 block mb-0.5 tracking-tighter">Indications</span>
                    <p className="text-gray-700 line-clamp-2 font-medium">{medicine.indications || 'Not listed'}</p>
                  </div>
                  <div className="leading-tight">
                    <span className="text-[10px] uppercase font-black text-gray-400 block mb-0.5 tracking-tighter">Dosage Instructions</span>
                    <p className="text-gray-700 line-clamp-2 font-medium">{medicine.dosage || 'Not listed'}</p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter block mb-0.5">Inventory</span>
                    <p className="text-2xl font-black text-gray-800 leading-none">{medicine.quantity} <span className="text-xs font-bold text-gray-400 ml-0.5 uppercase">{medicine.unit}</span></p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-slate-50 rounded-xl p-1.5 border border-slate-200/50">
                    <button type="button" onClick={() => updateQuantity(medicine.id, -1)} className="w-9 h-9 flex items-center justify-center rounded-lg bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all text-gray-500 font-bold active:scale-95">-</button>
                    <button type="button" onClick={() => updateQuantity(medicine.id, 1)} className="w-9 h-9 flex items-center justify-center rounded-lg bg-white border border-slate-200 shadow-sm hover:shadow-md transition-all text-gray-500 font-bold active:scale-95">+</button>
                  </div>
                </div>

                {(isLowStock || status !== ExpiryStatus.VALID) && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-tighter mb-2">Restock Online</p>
                    <div className="flex gap-2">
                      <a href={`https://www.netmeds.com/catalogsearch/result?q=${encodeURIComponent(medicine.name)}`} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-2 bg-green-50 text-green-700 text-xs font-bold rounded-lg hover:bg-green-100 transition-colors border border-green-200">
                        Netmeds
                      </a>
                      <a href={`https://www.apollopharmacy.in/search-medicines/${encodeURIComponent(medicine.name)}`} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-2 bg-orange-50 text-orange-700 text-xs font-bold rounded-lg hover:bg-orange-100 transition-colors border border-orange-200">
                        Apollo
                      </a>
                      <a href={`https://pharmeasy.in/search/all?name=${encodeURIComponent(medicine.name)}`} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-2 bg-teal-50 text-teal-700 text-xs font-bold rounded-lg hover:bg-teal-100 transition-colors border border-teal-200">
                        Pharmeasy
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredAndSortedMedicines.length === 0 && (
        <div className="py-24 flex flex-col items-center justify-center text-gray-300 bg-white/40 rounded-3xl border-4 border-dashed border-gray-100">
          <svg className="w-20 h-20 mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <p className="text-xl font-black uppercase tracking-widest opacity-30">Cabinet is Empty</p>
        </div>
      )}

      <style>{`
        @keyframes zoomIn {
          from { transform: scale(0.9) translateY(20px); opacity: 0; }
          to { transform: scale(1) translateY(0); opacity: 1; }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        .animate-zoom-in { animation: zoomIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .animate-fade-in { animation: fadeIn 0.2s ease-out forwards; }
      `}</style>
    </div>
  );
};

export default MedicineCabinet;
