import { initializeApp } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAclVnh6ezprnKazb9WI-SmJjV0GH73Xng",
  authDomain: "loner-games.firebaseapp.com",
  projectId: "loner-games",
  storageBucket: "loner-games.firebasestorage.app",
  messagingSenderId: "1038888301937",
  appId: "1:1038888301937:web:128795203c102e97b372d0"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

