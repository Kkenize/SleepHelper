import { renderNavbar } from "./navbar.js";

import {
    auth,
    isBCUser,
    logout,
    onAuthStateChanged
} from "./firebase.js";

renderNavbar("profile.html");

const profileLoading = document.querySelector("#profile-loading");
const profileContent = document.querySelector("#profile-content");

const profilePicture = document.querySelector("#profile-picture");
const profilePlaceholder = document.querySelector("#profile-placeholder");

const profileName = document.querySelector("#profile-name");
const profileEmail = document.querySelector("#profile-email");

const accountName = document.querySelector("#account-name");
const accountEmail = document.querySelector("#account-email");

const logoutButton = document.querySelector("#logout-button");
const profileMessage = document.querySelector("#profile-message");

function showDefaultPicture() {
    profilePicture.hidden = true;
    profilePlaceholder.hidden = false;
}

profilePicture.addEventListener("error", showDefaultPicture);

profilePicture.addEventListener("load", function () {
    profilePicture.hidden = false;
    profilePlaceholder.hidden = true;
});

onAuthStateChanged(auth, async function (user) {
    if (!user) {
        profileContent.hidden = true;
        window.location.replace("login.html");
        return;
    }

    if (!isBCUser(user)) {
        profileContent.hidden = true;

        try {
            await logout();
            window.location.replace("login.html");

        } catch (error) {
            console.error(error);

            profileLoading.textContent =
                "Access requires a verified Boston College email.";
        }

        return;
    }

    const name = user.displayName || "BC User";
    const email = user.email || "";

    profileName.textContent = name;
    profileEmail.textContent = email;

    accountName.textContent = name;
    accountEmail.textContent = email;

    showDefaultPicture();

    if (user.photoURL) {
        profilePicture.src = user.photoURL;
    }

    profileLoading.hidden = true;
    profileContent.hidden = false;

}, function (error) {
    console.error(error);

    profileLoading.textContent =
        "Unable to load your profile. Please refresh the page.";
});

logoutButton.addEventListener("click", async function () {
    logoutButton.disabled = true;

    try {
        await logout();

        window.location.replace("login.html");

    } catch (error) {
        console.error(error);

        profileMessage.textContent =
            "Unable to log out. Please try again.";

        logoutButton.disabled = false;
    }
});