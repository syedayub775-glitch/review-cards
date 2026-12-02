// ============================================================
// firebase-config.js  -  shared settings + helpers for all pages
// ============================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, getDoc, setDoc, collection, getDocs, writeBatch }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// 1) PASTE YOUR FIREBASE KEYS HERE
//    Firebase Console > Project settings > General > Your apps > Web app > SDK setup (Config)
export const firebaseConfig = {
  apiKey: "AIzaSyDMzOcW7ogMSSZ_vy5l3v-rsU6xz4SwTg4",
  authDomain: "review-card-f3994.firebaseapp.com",
  projectId: "review-card-f3994",
  storageBucket: "review-card-f3994.firebasestorage.app",
  messagingSenderId: "968368140635",
  appId: "1:968368140635:web:e60b5349a814b566fdea7e"
};

// 2) EASY-TO-CHANGE SETTINGS
export const RESELLER_PIN   = "11223344556677";        // PIN used to open the card setup panel
export const ADMIN_PASSWORD = "aslamibrahim123";   // Master password for admin.html
export const DEFAULT_COUNTRY_CODE = "91";    // Added when a WhatsApp number has only 10 digits
export const PUBLIC_BASE_URL = "";           // e.g. "https://yourname.github.io/review-cards/" (blank = auto-detect)

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
const cards = () => collection(db, "cards");

// ---------- Firestore helpers (one document per card, doc id = card number) ----------
export async function getCard(id) {
  const snap = await getDoc(doc(db, "cards", String(id)));
  return snap.exists() ? snap.data() : null;
}
export async function saveCard(id, d) {            // Register or update -> Active
  const data = { id: Number(id), status: "Active", businessName: d.businessName.trim(),
    city: d.city.trim(), category: d.category, googleUrl: d.googleUrl.trim(),
    whatsapp: d.whatsapp.trim(), instagram: d.instagram.trim(), updatedAt: Date.now() };
  await setDoc(doc(db, "cards", String(id)), data);
  return data;
}
const blank = (id) => ({ id: Number(id), status: "Available", businessName: "", city: "",
  category: "", googleUrl: "", whatsapp: "", instagram: "", updatedAt: Date.now() });
export async function resetCard(id) {              // Overwrites everything -> Available
  await setDoc(doc(db, "cards", String(id)), blank(id));
}
export async function listCards() {
  const s = await getDocs(cards());
  return s.docs.map(d => d.data()).sort((a, b) => a.id - b.id);
}
export async function bulkCreate(from, to) {       // Skips IDs that already exist
  const have = new Set((await listCards()).map(c => c.id));
  const ids = []; for (let i = from; i <= to; i++) if (!have.has(i)) ids.push(i);
  for (let i = 0; i < ids.length; i += 400) {
    const b = writeBatch(db);
    ids.slice(i, i + 400).forEach(n => b.set(doc(db, "cards", String(n)), blank(n)));
    await b.commit();
  }
  return ids.length;
}

// ---------- URL helpers ----------
export const cardUrl = (id) => new URL("card.html?id=" + id, PUBLIC_BASE_URL || location.href).href;
export const httpUrl = (u) => !u ? "" : /^https?:\/\//i.test(u) ? u : "https://" + u;
export function waUrl(n) {
  let d = (n || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.length === 10) d = DEFAULT_COUNTRY_CODE + d;
  return "https://wa.me/" + d;
}
export function igUrl(v) {
  v = (v || "").trim();
  if (!v) return "";
  return /instagram\.com/i.test(v) ? httpUrl(v) : "https://instagram.com/" + v.replace(/^@/, "");
}

// ---------- Session unlock (PIN or admin login) ----------
export const isUnlocked = () => sessionStorage.getItem("unlocked") === "1";
export const unlock = () => sessionStorage.setItem("unlocked", "1");

// ---------- Small toast message ----------
export function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg; document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}
