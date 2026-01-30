import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase 설정
const firebaseConfig = {
  apiKey: "AIzaSyBnq9jgJM287HhrpSl6zXUcRZHgyQEuOOo",
  authDomain: "smart-cart-d23d6.firebaseapp.com",
  projectId: "smart-cart-d23d6",
  storageBucket: "smart-cart-d23d6.firebasestorage.app",
  messagingSenderId: "1004910208197",
  appId: "1:1004910208197:web:94ce1ca463c375f033fcac",
  measurementId: "G-C5TNTKXDZH",
};

// Firebase 초기화
const app = initializeApp(firebaseConfig);

// Auth와 Firestore 인스턴스 생성
export const auth = getAuth(app);
export const db = getFirestore(app);
