import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyDrU2GikjhZjPt4KevvpvBiYwfVA35G8PM",
    authDomain: "sleephelper-df2a5.firebaseapp.com",
    projectId: "sleephelper-df2a5",
    storageBucket: "sleephelper-df2a5.firebasestorage.app",
    messagingSenderId: "751907630433",
    appId: "1:751907630433:web:3e60554f9881037767a920"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const provider = new GoogleAuthProvider();

provider.setCustomParameters({
    prompt: "select_account",
    hd: "bc.edu"
});

function isBCUser(user) {
    return Boolean(
        user &&
        user.emailVerified &&
        user.email &&
        user.email.toLowerCase().endsWith("@bc.edu")
    );
}

async function loginWithGoogle() {
    const result = await signInWithPopup(auth, provider);
    const user = result.user;

    if (!isBCUser(user)) {
        await signOut(auth);

        throw new Error(
            "Please sign in using your Boston College email address."
        );
    }

    return user;
}

async function logout() {
    await signOut(auth);
}

export {
    auth,
    isBCUser,
    loginWithGoogle,
    logout,
    onAuthStateChanged
};