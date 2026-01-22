# HealTrack Pro 🏥

HealTrack Pro is a comprehensive **Family Health Management System** built to help you organize medicines, track medical records, and manage family health profiles securely in the cloud.

![HealTrack Pro](https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=2070)

## 🚀 Key Features

### 🔐 Advanced Authentication & Security
- **Secure Access**: Powered by Firebase Authentication.
- **Verification**: Mandatory email verification to ensure genuine users.
- **Recovery**: Self-service "Forgot Password" flow.
- **Privacy**: **100% Data Isolation**. Your data is linked strictly to your account and cannot be accessed by others.

### 💊 Smart Medicine Cabinet
- **Inventory Management**: Track stock levels, forms (tablet, syrup, etc.), and quantities.
- **Expiry Tracker**: Visual indicators (Green/Yellow/Red) for medicine expiry status.
- **AI-Powered Entry**: 
    - **Scan**: Upload a photo of a medicine, and Gemini AI extracts the name, expiry, and basic info automatically.
    - **Cloud Storage**: Photos are stored securely in Cloudinary.
- **Manual Entry**: Detailed manual form for custom additions.

### 📂 Medical Records Hub
- **Digital Archive**: Store prescriptions and hospital reports.
- **Intelligent Analysis**: Upload a medical report, and Gemini AI analyzes it to extract the diagnosis, doctor's name, and key notes.
- **Cloud-Backed**: All images are uploaded to Cloudinary for instant access on any device.

### 📅 Daily Pill Schedule [NEW]
- **Time-Based Reminders**: Assign medicines to family members at specific times.
- **Dosage Tracking**: Specify dosage (e.g., "1 Tablet") and frequency.
- **Visual View**: Dedicated timeline view to manage daily medication intake.

### 🛒 Smart Restock [NEW]
- **Low Stock Alerts**: Automatically detects when medicines are running low (< 5 units).
- **Direct Buying Links**: Provides one-click search links to **Netmeds**, **Apollo Pharmacy**, and **Pharmeasy** for the specific medicine.

### 👨‍👩‍👧‍👦 Family Management
- Manage health profiles for multiple family members.
- Assign medicines and records to specific individuals.

## 🛠️ Technology Stack

- **Frontend**: React (TypeScript), Vite
- **Styling**: Tailwind CSS, PostCSS
- **Backend / Database**: Firebase Cloud Firestore (Real-time DB)
- **Authentication**: Firebase Auth (Email/Google)
- **Image Storage**: Cloudinary (Optimized media delivery)
- **AI Integration**: Google Gemini (Image analysis & OCR)
- **Hosting**: Firebase Hosting

## 📦 Installation & Setup

1.  **Clone the repository**
    ```bash
    git clone https://github.com/hrithiknl17/Medical-Cabinet-.git
    cd Medical-Cabinet-
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Environment Variables**
    Create a `.env` file with your keys (Gemini, Firebase, Cloudinary).

4.  **Run Locally**
    ```bash
    npm run dev
    ```

## ☁️ Deployment

This project is configured for **Firebase Hosting**.

```bash
npm run build
firebase deploy
```

## 🔒 License

MIT License - Created for the Medical Cabinet Project.
