// File: output/output_history.js

// PENTING: Anda perlu mengimpor ulang Firebase SDK dan konfigurasi di sini
// agar halaman output dapat mengakses database untuk loadCapturedData().

// Import Firebase SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInWithCustomToken, onAuthStateChanged, signInAnonymously } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, onSnapshot, query, where } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// DOM Elements
const userSubmissionLog = document.getElementById('userSubmissionLog');
const loadingIndicator = document.getElementById('loadingIndicator');

// --- FIREBASE SETUP ---
// Asumsi __firebase_config, __app_id, dll. tersedia di sini juga
const firebaseConfig = JSON.parse(typeof __firebase_config !== 'undefined' ? __firebase_config : '{}');
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

let db, auth, userId;
let isAuthReady = false;

// Ambil userId dari URL (dilewatkan dari halaman input)
const urlParams = new URLSearchParams(window.location.search);
const initialUserId = urlParams.get('userId');

try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    
    onAuthStateChanged(auth, async (user) => {
        // Logika auth seperti di input_data.js
        if (!user) {
            if (initialAuthToken) {
                await signInWithCustomToken(auth, initialAuthToken).catch(() => signInAnonymously(auth));
            } else {
                await signInAnonymously(auth);
            }
        }
        userId = auth.currentUser?.uid || initialUserId || 'anon_user';
        isAuthReady = true;
        loadCapturedData(); // Panggil fungsi saat auth siap
    });

} catch (e) {
    console.error("Firebase initialization failed:", e);
    if (loadingIndicator) loadingIndicator.textContent = "Error: Gagal memuat layanan database.";
}

const breachLogsCollectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'breach_logs');

function loadCapturedData() {
    if (!isAuthReady || !userSubmissionLog || !loadingIndicator) return;

    // Filter data HANYA milik pengguna saat ini
    const q = query(
        breachLogsCollectionRef,
        where('sourceId', '==', userId)
    );

    onSnapshot(q, (snapshot) => {
        loadingIndicator.classList.add('hidden');
        userSubmissionLog.innerHTML = ''; // Kosongkan tampilan sebelum diisi
        
        const sortedDocs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => {
                const timeA = a.timestamp?.toMillis() || new Date(a.breachTime).getTime();
                const timeB = b.timestamp?.toMillis() || new Date(b.breachTime).getTime();
                return timeB - timeA; // Urutkan terbaru di atas
            });

        let dataFound = false;

        sortedDocs.forEach(doc => {
            const data = doc;
            let content = '';
            let logTime = data.breachTime ? new Date(data.breachTime).toLocaleString('id-ID') : 'Waktu tidak tersedia';
            
            if (data.type === 'CARD_DATA') {
                dataFound = true;
                content = `
                    <p class="text-sm font-medium text-gray-800">Data Sensitif Dikirim pada: ${logTime}</p>
                    <ul class="ml-4 text-xs text-gray-600 list-disc pl-4">
                        <li>Nomor Kartu: ${data.card}</li>
                        <li>Password Medsos: ${data.socmed_pass}</li>
                    </ul>
                `;
            } else if (data.type === 'LOGIN') {
                 return; 
            }

            const logEntry = document.createElement('div');
            logEntry.className = 'p-3 bg-white border border-gray-200 rounded-lg shadow-sm mb-3';
            logEntry.innerHTML = content;
            
            userSubmissionLog.appendChild(logEntry);
        });

        if (!dataFound) {
            userSubmissionLog.innerHTML = '<p class="text-gray-500 text-center text-sm">Anda belum mengirimkan data sensitif.</p>';
        }
    }, (error) => {
        console.error("Snapshot error:", error);
        if (loadingIndicator) loadingIndicator.textContent = "Error saat memuat riwayat data.";
    });
}