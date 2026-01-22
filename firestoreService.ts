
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
import { Medicine, MedicalRecord, Prescription } from "./types";

const MEDICINES_COLLECTION = "medicines";
const RECORDS_COLLECTION = "medical_records";

// --- Medicines ---
export const addMedicineToFirestore = async (userId: string, medicine: Medicine) => {
    try {
        const docRef = await addDoc(collection(db, MEDICINES_COLLECTION), {
            ...medicine,
            userId,
            createdAt: new Date()
        });
        return { ...medicine, id: docRef.id }; // Return with Firestore ID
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
    try {
        await deleteDoc(doc(db, MEDICINES_COLLECTION, medicineId));
    } catch (e) {
        console.error("Error deleting medicine: ", e);
        throw e;
    }
};

export const updateMedicineInFirestore = async (medicineId: string, updates: Partial<Medicine>) => {
    try {
        const medRef = doc(db, MEDICINES_COLLECTION, medicineId);
        await updateDoc(medRef, updates);
    } catch (e) {
        console.error("Error updating medicine: ", e);
        throw e;
    }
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
    try {
        await deleteDoc(doc(db, RECORDS_COLLECTION, recordId));
    } catch (e) {
        console.error("Error deleting record: ", e);
        throw e;
    }
};
