
import {
    collection,
    addDoc,
    query,
    where,
    getDocs,
    deleteDoc,
    doc,
    updateDoc
} from "firebase/firestore";
import { db } from "./firebaseConfig";
import { Medicine, MedicalRecord, Prescription, FamilyMember } from "./types";

const MEDICINES_COLLECTION = "medicines";
const RECORDS_COLLECTION = "medical_records";
const PRESCRIPTIONS_COLLECTION = "prescriptions";
const MEMBERS_COLLECTION = "members";

// --- Medicines ---
export const addMedicineToFirestore = async (userId: string, medicine: Medicine) => {
    try {
        const docRef = await addDoc(collection(db, MEDICINES_COLLECTION), {
            ...medicine,
            userId,
            createdAt: new Date()
        });
        return { ...medicine, id: docRef.id };
    } catch (e) {
        console.error("Error adding medicine: ", e);
        throw e;
    }
};

export const getMedicinesFromFirestore = async (userId: string): Promise<Medicine[]> => {
    try {
        const q = query(collection(db, MEDICINES_COLLECTION), where("userId", "==", userId));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Medicine));
    } catch (e) {
        console.error("Error getting medicines: ", e);
        return [];
    }
};

export const deleteMedicineFromFirestore = async (medicineId: string) => {
    await deleteDoc(doc(db, MEDICINES_COLLECTION, medicineId));
};

export const updateMedicineInFirestore = async (medicineId: string, updates: Partial<Medicine>) => {
    await updateDoc(doc(db, MEDICINES_COLLECTION, medicineId), updates);
};


// --- Medical Records ---
export const addRecordToFirestore = async (userId: string, record: MedicalRecord) => {
    try {
        const docRef = await addDoc(collection(db, RECORDS_COLLECTION), {
            ...record,
            userId,
            createdAt: new Date()
        });
        return { ...record, id: docRef.id };
    } catch (e) {
        console.error("Error adding record: ", e);
        throw e;
    }
};

export const getRecordsFromFirestore = async (userId: string): Promise<MedicalRecord[]> => {
    try {
        const q = query(collection(db, RECORDS_COLLECTION), where("userId", "==", userId));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as MedicalRecord));
    } catch (e) {
        console.error("Error getting records: ", e);
        return [];
    }
};

export const deleteRecordFromFirestore = async (recordId: string) => {
    await deleteDoc(doc(db, RECORDS_COLLECTION, recordId));
};


// --- Prescriptions ---
export const addPrescriptionToFirestore = async (userId: string, prescription: Prescription) => {
    try {
        const docRef = await addDoc(collection(db, PRESCRIPTIONS_COLLECTION), {
            ...prescription,
            userId,
            createdAt: new Date()
        });
        return { ...prescription, id: docRef.id };
    } catch (e) {
        console.error("Error adding prescription: ", e);
        throw e;
    }
};

export const getPrescriptionsFromFirestore = async (userId: string): Promise<Prescription[]> => {
    try {
        const q = query(collection(db, PRESCRIPTIONS_COLLECTION), where("userId", "==", userId));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Prescription));
    } catch (e) {
        return [];
    }
};

export const deletePrescriptionFromFirestore = async (id: string) => {
    await deleteDoc(doc(db, PRESCRIPTIONS_COLLECTION, id));
};


// --- Family Members ---
export const addMemberToFirestore = async (userId: string, member: FamilyMember) => {
    try {
        const docRef = await addDoc(collection(db, MEMBERS_COLLECTION), {
            ...member,
            userId,
            createdAt: new Date()
        });
        return { ...member, id: docRef.id };
    } catch (e) {
        console.error("Error adding member: ", e);
        throw e;
    }
};

export const getMembersFromFirestore = async (userId: string): Promise<FamilyMember[]> => {
    try {
        const q = query(collection(db, MEMBERS_COLLECTION), where("userId", "==", userId));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as FamilyMember));
    } catch (e) {
        return [];
    }
};

export const deleteMemberFromFirestore = async (id: string) => {
    await deleteDoc(doc(db, MEMBERS_COLLECTION, id));
};


// --- Dosage Schedules ---
const SCHEDULES_COLLECTION = "schedules";

export const addScheduleToFirestore = async (userId: string, schedule: any) => {
    try {
        const docRef = await addDoc(collection(db, SCHEDULES_COLLECTION), {
            ...schedule,
            userId,
            createdAt: new Date()
        });
        return { ...schedule, id: docRef.id };
    } catch (e) {
        console.error("Error adding schedule: ", e);
        throw e;
    }
};

export const getSchedulesFromFirestore = async (userId: string) => {
    try {
        const q = query(collection(db, SCHEDULES_COLLECTION), where("userId", "==", userId));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as any));
    } catch (e) {
        return [];
    }
};

export const deleteScheduleFromFirestore = async (id: string) => {
    await deleteDoc(doc(db, SCHEDULES_COLLECTION, id));
};
