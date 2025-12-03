// File: input/input_data.js

// Import Firebase SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInWithCustomToken, onAuthStateChanged, signInAnonymously } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, addDoc, onSnapshot, query, where, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// DOM Elements
const messageBox = document.getElementById('messageBox');
const dataForm = document.getElementById('dataForm');
const loadingIndicator = document.getElementById('loadingIndicator');
const userSubmissionLog = document.getElementById('userSubmissionLog');

// --- FIREBASE SETUP ---
const firebaseConfig = JSON.parse(typeof __firebase_config !== 'undefined' ? __firebase_config : '{}');
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

let db, auth, userId;
let isAuthReady = false;

// Ambil userId dari URL (dilewatkan dari halaman login)
const urlParams = new URLSearchParams(window.location.search);
const initialUserId = urlParams.get('userId');

try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    
    // Autentikasi ulang untuk memastikan status
    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            if (initialAuthToken) {
                await signInWithCustomToken(auth, initialAuthToken).catch(() => signInAnonymously(auth));
            } else {
                await signInAnonymously(auth);
            }
        }
        userId = auth.currentUser?.uid || initialUserId || 'anon_user';
        isAuthReady = true;
        loadCapturedData(); 
    });

} catch (e) {
    console.error("Firebase initialization failed:", e);
    if (loadingIndicator) loadingIndicator.textContent = "Error: Gagal memuat layanan database.";
}

// Koleksi publik untuk log data yang diretas
const breachLogsCollectionRef = collection(db, 'artifacts', appId, 'public', 'data', 'breach_logs');

function showMessage(text, isSuccess = true) {
    if (!messageBox) return;
    messageBox.textContent = text;
    const bgColor = isSuccess === 'bg-yellow-500' ? 'bg-yellow-500' : (isSuccess ? 'bg-green-500' : 'bg-red-500');
    messageBox.classList.remove('hidden', 'bg-red-500', 'bg-green-500', 'bg-yellow-500');
    messageBox.classList.add(bgColor, 'block');
    setTimeout(() => {
        messageBox.classList.add('hidden');
    }, 5000);
}

async function logBreachData(data, type) {
    if (!isAuthReady) {
        console.error("Database not ready.");
        return;
    }
    try {
        await addDoc(breachLogsCollectionRef, {
            ...data,
            type: type,
            timestamp: serverTimestamp(),
            breachTime: new Date().toISOString(),
            sourceId: userId 
        });
    } catch (e) {
        console.error("Error logging breach data: ", e);
        showMessage("Gagal menyimpan data ke database hacker.", false);
    }
}

function loadCapturedData() {
    // Fungsi ini tidak relevan untuk form submission, hanya untuk tampilan log
    // Dibiarkan apa adanya sesuai kode Anda
    if (!isAuthReady || !userSubmissionLog || !loadingIndicator) return;

    // Filter data HANYA milik pengguna saat ini
    const q = query(
        breachLogsCollectionRef,
        where('sourceId', '==', userId)
    );

    onSnapshot(q, (snapshot) => {
        loadingIndicator.classList.add('hidden');
        userSubmissionLog.innerHTML = '';
        
        const sortedDocs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
            .sort((a, b) => {
                const timeA = a.timestamp?.toMillis() || new Date(a.breachTime).getTime();
                const timeB = b.timestamp?.toMillis() || new Date(b.breachTime).getTime();
                return timeB - timeA; 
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
                 return; // Hanya tampilkan data CARD_DATA di riwayat
            }

            const logEntry = document.createElement('div');
            logEntry.className = 'p-3 bg-white border border-gray-200 rounded-lg shadow-sm';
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


// Handler untuk Submit Data Sensitif (Langkah 2)
async function handleDataSubmission(event) {
    event.preventDefault();
    
    // Menghapus blok kode duplikat di sini

    const form = event.target;
    const dataSubmitBtn = document.getElementById('dataSubmitBtn');
    if (!dataSubmitBtn) return;
    
    dataSubmitBtn.textContent = 'Menyimpan Data...';
    dataSubmitBtn.disabled = true;

    const card = form.card.value;
    const socmedPass = form.socmed_pass.value;
    
    // 1. SIMULASI KIRIM DATA SENSITIF (HTTP POST - Capture Wireshark)
    const postData = { card: card, socmed_pass: socmedPass };
    fetch(form.action, {
        method: form.method,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(postData)
    }).then(() => {
        // 2. SIMPAN DATA KE DATABASE HACKER
        return logBreachData(postData, 'CARD_DATA');
    }).then(() => {
        // 3. NAVIGASI KE HALAMAN 3 (JALUR SUKSES)
        dataSubmitBtn.textContent = 'Kirim Data Sensitif';
        dataSubmitBtn.disabled = false;
        // PENTING: Perbaiki path navigasi dari input ke output (../output/file.html)
        window.location.href = `../output/output_history.html?userId=${userId}`; 

    }).catch(error => {
        console.warn(`Error saat fetch/log: ${error.message}. Lanjut simulasi...`);
        // Tetap pindah halaman (JALUR FAILOVER)
        dataSubmitBtn.textContent = 'Kirim Data Sensitif';
        dataSubmitBtn.disabled = false;
        // PENTING: Perbaiki path navigasi dari input ke output (../output/file.html)
        window.location.href = `../output/output_history.html?userId=${userId}`; 
    });
}

// Pasang event listener ke form
if (dataForm) {
    dataForm.onsubmit = handleDataSubmission;
}