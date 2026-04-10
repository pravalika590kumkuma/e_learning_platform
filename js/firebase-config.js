// js/firebase-config.js
const firebaseConfig = {
  apiKey: "AIzaSyBiUVbT-IBH5de-6g8iUecoPPnW-_bJZk0",
  authDomain: "elearning-platform-e533d.firebaseapp.com",
  projectId: "elearning-platform-e533d",
  storageBucket: "elearning-platform-e533d.firebasestorage.app",
  messagingSenderId: "630671996944",
  appId: "1:630671996944:web:d79e8e2861e8dbd22df295"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
