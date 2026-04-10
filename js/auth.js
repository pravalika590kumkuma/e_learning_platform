// js/auth.js
const signupForm = document.getElementById("signup-form");
const loginForm = document.getElementById("login-form");
const errorMessage = document.getElementById("error-message");
const loader = document.getElementById("loader");
const submitBtn = document.getElementById("submit-btn");

const toggleLoading = (isLoading) => {
  if (isLoading) {
    submitBtn.classList.add("hidden");
    loader.style.display = "block";
  } else {
    submitBtn.classList.remove("hidden");
    loader.style.display = "none";
  }
};

const showError = (message) => {
  errorMessage.textContent = message;
  errorMessage.classList.remove("hidden");
};

const redirectBasedOnRole = (role) => {
  if (role === "student") {
    window.location.href = "student-dashboard.html";
  } else if (role === "faculty") {
    window.location.href = "faculty-dashboard.html";
  } else {
    showError("Invalid role assigned.");
  }
};

// Handle Signup
// Handle Signup
if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorMessage.classList.add("hidden");
    errorMessage.style.color = "var(--danger-color)";

    const name = document.getElementById("name").value.trim();
    const rollno = document.getElementById("rollno").value.trim().toUpperCase();
    const branch = document.getElementById("branch").value;
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    let role = "";
    if (rollno.endsWith("S")) role = "student";
    else if (rollno.endsWith("F")) role = "faculty";
    else {
      showError("Roll No must end with 'S' for Student or 'F' for Faculty.");
      return;
    }

    try {
      toggleLoading(true);

      // Check for duplicate Roll No or Email
      const rollnoQuery = await db.collection("users").where("rollno", "==", rollno).get();
      if (!rollnoQuery.empty) {
        showError("This Roll No is already registered.");
        toggleLoading(false);
        return;
      }
      const emailQuery = await db.collection("users").where("email", "==", email).get();
      if (!emailQuery.empty) {
        showError("This Email is already registered.");
        toggleLoading(false);
        return;
      }

      // Create User with Firebase Auth
      const userCredential = await auth.createUserWithEmailAndPassword(email, password);
      const user = userCredential.user;

      await db.collection("users").doc(user.uid).set({
        uid: user.uid,
        name: name,
        rollno: rollno,
        role: role,
        branch: branch,
        email: email,
        createdAt: new Date()
      });

      redirectBasedOnRole(role);

    } catch (error) {
      showError(error.message);
      toggleLoading(false);
    }
  });
}

// Handle Login
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorMessage.classList.add("hidden");

    const rollno = document.getElementById("rollno").value.trim().toUpperCase();
    const password = document.getElementById("password").value;

    try {
      toggleLoading(true);

      // Find user email by rollno
      const rollnoQuery = await db.collection("users").where("rollno", "==", rollno).get();
      if (rollnoQuery.empty) {
        showError("No account found with this Roll No.");
        toggleLoading(false);
        return;
      }

      const userDoc = rollnoQuery.docs[0];
      const userData = userDoc.data();
      const emailToLogin = userData.email;

      // Authenticate with Firebase using retrieved email
      await auth.signInWithEmailAndPassword(emailToLogin, password);

      redirectBasedOnRole(userData.role);
    } catch (error) {
      showError(error.message);
      toggleLoading(false);
    }
  });
}

// Auto Logout Timer Logic (10 minutes)
let inactivityTimer;
const resetTimer = () => {
  clearTimeout(inactivityTimer);
  inactivityTimer = setTimeout(() => {
    if (auth && auth.currentUser) {
      console.log("Logged out due to inactivity");
      window.logoutUser();
    }
  }, 900000); // 15 minutes
};

window.addEventListener('load', resetTimer);
document.addEventListener('mousemove', resetTimer);
document.addEventListener('keypress', resetTimer);
document.addEventListener('click', resetTimer);
document.addEventListener('scroll', resetTimer);

// Global Auth State Checker
window.checkAuthState = (requiredRole = null) => {
  return new Promise((resolve, reject) => {
    auth.onAuthStateChanged(async (user) => {
      if (user) {
        // User logged in, fetch data
        const userDoc = await db.collection("users").doc(user.uid).get();
        if (userDoc.exists) {
          const userData = userDoc.data();
          if (requiredRole && userData.role !== requiredRole) {
            window.location.href = userData.role === 'student' ? 'student-dashboard.html' : 'faculty-dashboard.html';
            reject("Wrong Role");
          } else {
            resolve(userData);
          }
        } else {
          window.location.href = "login.html";
          reject("No Doc");
        }
      } else {
        // Redirect to login
        window.location.href = "login.html";
        reject("Not logged in");
      }
    });
  });
};

window.logoutUser = () => {
  auth.signOut().then(() => {
    window.location.href = "index.html";
  });
};
