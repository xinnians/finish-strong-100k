// Cloud backup for 百公里聖誕樹: Google sign-in + Firestore.
// Does nothing until firebase-config.js is filled in; the page then runs local-only.
import { firebaseConfig } from "./firebase-config.js";

if (firebaseConfig && firebaseConfig.apiKey) {
  const base = "https://www.gstatic.com/firebasejs/10.12.2/";
  const [appMod, authMod, fsMod] = await Promise.all([
    import(base + "firebase-app.js"),
    import(base + "firebase-auth.js"),
    import(base + "firebase-firestore.js"),
  ]);
  const app = appMod.initializeApp(firebaseConfig);
  const auth = authMod.getAuth(app);
  const db = fsMod.getFirestore(app);

  const uid = () => {
    if (!auth.currentUser) throw new Error("not signed in");
    return auth.currentUser.uid;
  };
  // challenges/{uid}                 -> { entries: { "2026-11-20": { km, thanks, t, img } } }
  // challenges/{uid}/photos/{date}   -> { d: "data:image/jpeg;base64,..." }
  const stateRef = () => fsMod.doc(db, "challenges", uid());
  const photoRef = (date) => fsMod.doc(db, "challenges", uid(), "photos", date);

  window.XmasCloud = {
    auth: true,
    savedText: "已備份到雲端，換裝置登入就看得到。",
    onUser(cb) {
      authMod.onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, name: u.displayName || u.email || "" } : null));
    },
    signIn() {
      return authMod.signInWithPopup(auth, new authMod.GoogleAuthProvider());
    },
    signOut() {
      return authMod.signOut(auth);
    },
    async getState() {
      const snap = await fsMod.getDoc(stateRef());
      return snap.exists() ? snap.data() : { entries: {} };
    },
    setState(body) {
      return fsMod.setDoc(stateRef(), body);
    },
    async getImg(date) {
      const snap = await fsMod.getDoc(photoRef(date));
      return snap.exists() ? snap.data().d : null;
    },
    setImg(date, dataUrl) {
      return dataUrl ? fsMod.setDoc(photoRef(date), { d: dataUrl }) : fsMod.deleteDoc(photoRef(date));
    },
  };
  window.dispatchEvent(new Event("xmascloud-ready"));
}
