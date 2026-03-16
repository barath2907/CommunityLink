import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyAo8RMHtJ1EOeK56kypUthc_V4II37s2RQ",
  authDomain: "communitylink-701e1.firebaseapp.com",
  projectId: "communitylink-701e1",
  storageBucket: "communitylink-701e1.firebasestorage.app",
  messagingSenderId: "713261939525",
  appId: "1:713261939525:web:14715229d14fa5c3e95c2c",
  measurementId: "G-G61TBXP8NL"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
