// File: login/login.js

// Mendapatkan elemen formulir
const loginForm = document.getElementById('loginForm');
const errorMessage = document.getElementById('errorMessage');

// Menambahkan event listener saat formulir di-submit
loginForm.addEventListener('submit', function(event) {
    // Mencegah formulir melakukan submit/reload halaman secara default
    event.preventDefault(); 

    // --- 1. AMBIL DATA INPUT ---
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    // --- 2. LOGIKA VALIDASI SEDERHANA (Ganti dengan logika Anda) ---
    // Contoh validasi: Cek jika username = "admin" dan password = "123"
    if (username === 'admin' && password === '123') {
        
        // Login BERHASIL: Lakukan pengalihan halaman
        
        // Path ke halaman berikutnya: Keluar dari folder /login (..)
        // lalu masuk ke /input/input_data.html
        const nextPagePath = '../input/input_data.html';
        
        // PERINTAH PENGALIHAN HALAMAN UTAMA:
        window.location.href = nextPagePath; 
        
    } else {
        // Login GAGAL: Tampilkan pesan error
        errorMessage.textContent = 'Username atau Password salah. Silakan coba lagi.';
        // (Opsional) Kosongkan field password
        document.getElementById('password').value = ''; 
    }
});