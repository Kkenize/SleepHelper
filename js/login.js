import { renderNavbar } from "./navbar.js";

import {
    auth,
    isBCUser,
    loginWithGoogle,
    logout
} from "./firebase.js";

renderNavbar("login.html");

const loginButton = document.querySelector("#google-login");
const loginMessage = document.querySelector("#login-message");

async function initializeLogin() {
    try {
        await auth.authStateReady();

        if (isBCUser(auth.currentUser)) {
            window.location.replace("profile.html");
            return;
        }

        if (auth.currentUser) {
            await logout();
        }

        loginMessage.textContent = "";
        loginButton.disabled = false;

    } catch (error) {
        console.error(error);

        loginMessage.textContent =
            "Unable to initialize sign-in. Please refresh the page.";
    }
}

loginButton.addEventListener("click", async function () {
    loginButton.disabled = true;
    loginMessage.textContent = "Signing in...";

    try {
        await loginWithGoogle();

        window.location.replace("profile.html");

    } catch (error) {
        console.error(error);

        if (error.code === "auth/popup-closed-by-user") {
            loginMessage.textContent = "Sign-in was cancelled.";

        } else if (error.code === "auth/popup-blocked") {
            loginMessage.textContent =
                "Please allow pop-ups and try again.";

        } else if (error.code === "auth/unauthorized-domain") {
            loginMessage.textContent =
                "This website domain is not authorized in Firebase.";

        } else if (!error.code) {
            loginMessage.textContent = error.message;

        } else {
            loginMessage.textContent =
                "Unable to sign in. Please try again.";
        }

        loginButton.disabled = false;
    }
});

initializeLogin();