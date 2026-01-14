import { initializeApp } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, updateDoc, collection, addDoc, getDocs, deleteDoc, query, where, orderBy, limit } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/9.22.0/firebase-analytics.js";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "2jhXeqKPhIC9NeiV3XKUh1Cw98urTmRoF5KGxGPy",
    authDomain: "riyaa-s.firebaseapp.com",
    projectId: "riyaa-s",
    storageBucket: "riyaa-s.firebasestorage.app",
    messagingSenderId: "442756649134",
    appId: "1:442756649134:web:97a6084216fd0048535d3f",
    measurementId: "G-E6ZBN75HY2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

// Global variables (now within module scope or passed explicitly if needed)
let mediaRecorder;
let audioChunks = [];
let recordedAudio = [];
let letters = [];
let jarNotes = [];
let photos = [];
let isLoggedIn = false;
let currentPartner = null; // 1 or 2
let affectionMessages = [];
let currentUser = null;
let partnerUid = null;

// Firebase Auth State Listener
onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user;
        isLoggedIn = true;
        showSection("dashboard");
        document.querySelector("nav").style.display = "block";
        loadUserData();
        updateCountdown();
        setInterval(updateCountdown, 1000);
        updateDaysTogether();
        setInterval(updateDaysTogether, 1000);
        setDailyQuote();
        createFloatingHearts();
        updatePartnerDisplay();
        loadAffectionMessages();
        setInterval(checkForNewAffection, 2000);
    } else {
        currentUser = null;
        isLoggedIn = false;
        showSection("login");
        document.querySelector("nav").style.display = "none";
    }
});

// Load data from localStorage on page load (fallback)
window.onload = function() {
    setDailyQuote();
    createFloatingHearts();
    loadData();
};

// Navigation
function showSection(sectionId) {
    document.querySelectorAll("section").forEach(section => {
        section.classList.remove("active");
    });
    document.getElementById(sectionId).classList.add("active");

    // Update mobile navigation active states
    document.querySelectorAll(".mobile-nav button").forEach(btn => {
        btn.classList.remove("active");
    });
    const mobileBtn = document.querySelector(`.mobile-nav button[onclick="showSection("${sectionId}")"]`);
    if (mobileBtn) {
        mobileBtn.classList.add("active");
    }
}

// Dashboard functions
function updateDaysTogether() {
    const anniversaryDate = new Date(document.getElementById("anniversary-date").value);
    if (anniversaryDate) {
        const now = new Date();
        const diff = now - anniversaryDate;

        if (diff > 0) {
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            document.getElementById("days-together").textContent =
                `${days.toString().padStart(2, "0")}:${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

            // Update love meter based on days together
            updateLoveMeter(days);
        } else {
            document.getElementById("days-together").textContent = "00:00:00:00";
        }
    }
}

function updateLoveMeter(days) {
    const loveMeter = document.getElementById("love-meter-fill");
    if (loveMeter) {
        // Love grows over time (max at 365 days = 100%)
        const lovePercentage = Math.min((days / 365) * 100, 100);
        loveMeter.style.width = lovePercentage + "%";
    }
}

function setDailyQuote() {
    const quotes = [
        "Love is not about how many days, but how much you love each day.",
        "You are my today and all of my tomorrows.",
        "In your arms is where I belong.",
        "Every love story is beautiful, but ours is my favorite.",
        "You make my heart skip a beat.",
        "Together is my favorite place to be.",
        "I love you more than words can express.",
        "You are the best thing that's ever happened to me."
    ];
    const today = new Date().getDate();
    document.getElementById("daily-quote").textContent = quotes[today % quotes.length];
}

// Countdown functions
function updateCountdown() {
    const meetingDate = new Date(document.getElementById("meeting-date").value);
    if (meetingDate) {
        const now = new Date();
        const diff = meetingDate - now;

        if (diff > 0) {
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            document.getElementById("days").textContent = days.toString().padStart(2, "0");
            document.getElementById("hours").textContent = hours.toString().padStart(2, "0");
            document.getElementById("minutes").textContent = minutes.toString().padStart(2, "0");
            document.getElementById("seconds").textContent = seconds.toString().padStart(2, "0");
        } else {
            document.getElementById("days").textContent = "🎉";
            document.getElementById("hours").textContent = "We're";
            document.getElementById("minutes").textContent = "together";
            document.getElementById("seconds").textContent = "🎉";
            celebrateMeeting();
        }
    }
}

function celebrateMeeting() {
    const display = document.getElementById("affection-display");
    display.innerHTML = "🎉💖🎊";
    display.classList.add("floating-hearts");
    setTimeout(() => {
        display.innerHTML = "";
        display.classList.remove("floating-hearts");
    }, 5000);
}

// Photo upload functions
document.getElementById("photo-upload").addEventListener("change", function(e) {
    const files = e.target.files;
    for (let file of files) {
        const reader = new FileReader();
        reader.onload = function(event) {
            const photo = {
                src: event.target.result,
                caption: prompt("Add a caption for this memory:") || "Our beautiful memory",
                timestamp: new Date()
            };
            savePhotoToFirestore(photo);
        };
        reader.readAsDataURL(file);
    }
});

function displayPhotos() {
    const gallery = document.getElementById("photo-gallery");
    gallery.innerHTML = "";
    photos.forEach(photo => {
        const photoItem = document.createElement("div");
        photoItem.className = "photo-item";
        photoItem.innerHTML = `
            <img src="${photo.src}" alt="Memory">
            <div class="caption">${photo.caption}</div>
        `;
        gallery.appendChild(photoItem);
    });
}

// Love letters functions
function saveLetter() {
    const content = document.getElementById("letter-content").value.trim();
    if (content) {
        const letter = {
            content: content,
            date: new Date().toLocaleDateString(),
            timestamp: new Date()
        };
        document.getElementById("letter-content").value = "";
        saveLetterToFirestore(letter);
    }
}

function displayLetters() {
    const list = document.getElementById("letters-list");
    list.innerHTML = "";
    letters.forEach(letter => {
        const letterItem = document.createElement("div");
        letterItem.className = "letter-item";
        letterItem.innerHTML = `
            <p><strong>${letter.date}</strong></p>
            <p>${letter.content}</p>
        `;
        list.appendChild(letterItem);
    });
}

// Voice notes functions
document.getElementById("record-btn").addEventListener("click", startRecording);
document.getElementById("stop-btn").addEventListener("click", stopRecording);

async function startRecording() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRecorder = new MediaRecorder(stream);
        audioChunks = [];

        mediaRecorder.ondataavailable = function(event) {
            audioChunks.push(event.data);
        };

        mediaRecorder.onstop = function() {
            const audioBlob = new Blob(audioChunks, { type: "audio/wav" });
            const audioUrl = URL.createObjectURL(audioBlob);
            const voiceNote = {
                id: Date.now(),
                url: audioUrl,
                date: new Date().toLocaleDateString()
            };
            recordedAudio.push(voiceNote);
            displayVoiceNotes();
            saveData();
        };

        mediaRecorder.start();
        document.getElementById("record-btn").disabled = true;
        document.getElementById("stop-btn").disabled = false;
    } catch (error) {
        console.error("Error accessing microphone:", error);
        alert("Could not access microphone. Please check permissions.");
    }
}

function stopRecording() {
    if (mediaRecorder && mediaRecorder.state === "recording") {
        mediaRecorder.stop();
        document.getElementById("record-btn").disabled = false;
        document.getElementById("stop-btn").disabled = true;
    }
}

function displayVoiceNotes() {
    const list = document.getElementById("voice-list");
    list.innerHTML = "";
    recordedAudio.forEach(note => {
        const voiceItem = document.createElement("div");
        voiceItem.className = "voice-item";
        voiceItem.innerHTML = `
            <p><strong>${note.date}</strong></p>
            <audio controls src="${note.url}"></audio>
        `;
        list.appendChild(voiceItem);
    });
}

// Virtual affection functions
function sendHug() {
    const avatar1 = document.getElementById("avatar1");
    const avatar2 = document.getElementById("avatar2");
    const display = document.getElementById("affection-display");

    avatar1.classList.add("hugging");
    avatar2.classList.add("hugging");
    display.innerHTML = "🤗 Sending a warm hug! 🤗";
    display.classList.add("floating-hearts");

    setTimeout(() => {
        avatar1.classList.remove("hugging");
        avatar2.classList.remove("hugging");
        display.innerHTML = "";
        display.classList.remove("floating-hearts");
    }, 3000);
}

function sendKiss() {
    const avatar1 = document.getElementById("avatar1");
    const avatar2 = document.getElementById("avatar2");
    const display = document.getElementById("affection-display");

    avatar1.classList.add("kissing");
    avatar2.classList.add("kissing");
    display.innerHTML = "💋 Sending a sweet kiss! 💋";
    display.classList.add("floating-hearts");

    setTimeout(() => {
        avatar1.classList.remove("kissing");
        avatar2.classList.remove("kissing");
        display.innerHTML = "";
        display.classList.remove("floating-hearts");
    }, 3000);
}

// Love jar functions
function addToJar() {
    const note = document.getElementById("jar-note").value.trim();
    if (note) {
        const jarNote = {
            content: note,
            date: new Date().toLocaleDateString(),
            timestamp: new Date()
        };
        document.getElementById("jar-note").value = "";
        saveJarNoteToFirestore(jarNote);
    }
}

function displayJarContents() {
    const contents = document.getElementById("jar-contents");
    contents.innerHTML = "";
    jarNotes.forEach(note => {
        const jarItem = document.createElement("div");
        jarItem.className = "jar-item";
        jarItem.innerHTML = `
            <p><strong>${note.date}</strong></p>
            <p>${note.content}</p>
        `;
        contents.appendChild(jarItem);
    });
}

function saveLoginStatus() {
    localStorage.setItem("romanticApp_isLoggedIn", isLoggedIn);
}

// Data persistence
function saveData() {
    localStorage.setItem("romanticApp_letters", JSON.stringify(letters));
    localStorage.setItem("romanticApp_jarNotes", JSON.stringify(jarNotes));
    localStorage.setItem("romanticApp_photos", JSON.stringify(photos));
    localStorage.setItem("romanticApp_voiceNotes", JSON.stringify(recordedAudio));
    localStorage.setItem("romanticApp_currentPartner", currentPartner);
    localStorage.setItem("romanticApp_partner1", document.getElementById("partner1").value);
    localStorage.setItem("romanticApp_partner2", document.getElementById("partner2").value);
    localStorage.setItem("romanticApp_anniversary", document.getElementById("anniversary-date").value);
    localStorage.setItem("romanticApp_meeting", document.getElementById("meeting-date").value);
    localStorage.setItem("romanticApp_meetingNote", document.getElementById("meeting-note").value);
    saveLoginStatus();
}

function loadData() {
    letters = JSON.parse(localStorage.getItem("romanticApp_letters")) || [];
    jarNotes = JSON.parse(localStorage.getItem("romanticApp_jarNotes")) || [];
    photos = JSON.parse(localStorage.getItem("romanticApp_photos")) || [];
    recordedAudio = JSON.parse(localStorage.getItem("romanticApp_voiceNotes")) || [];
    moodHistory = JSON.parse(localStorage.getItem("romanticApp_moodHistory")) || [];
    reminders = JSON.parse(localStorage.getItem("romanticApp_reminders")) || [];
    goals = JSON.parse(localStorage.getItem("romanticApp_goals")) || [];
    playlist = JSON.parse(localStorage.getItem("romanticApp_playlist")) || [];
    currentPartner = localStorage.getItem("romanticApp_currentPartner") || null;

    // Convert date strings back to Date objects
    reminders.forEach(reminder => {
        reminder.time = new Date(reminder.time);
    });
    goals.forEach(goal => {
        if (goal.deadline) goal.deadline = new Date(goal.deadline);
        goal.created = new Date(goal.created);
    });
    playlist.forEach(song => {
        song.added = new Date(song.added);
    });

    document.getElementById("partner1").value = localStorage.getItem("romanticApp_partner1") || "";
    document.getElementById("partner2").value = localStorage.getItem("romanticApp_partner2") || "";
    document.getElementById("anniversary-date").value = localStorage.getItem("romanticApp_anniversary") || "";
    document.getElementById("meeting-date").value = localStorage.getItem("romanticApp_meeting") || "";
    document.getElementById("meeting-note").value = localStorage.getItem("romanticApp_meetingNote") || "";

    displayLetters();
    displayJarContents();
    displayPhotos();
    displayVoiceNotes();
    displayMoodHistory();
    displayReminders();
    displayGoals();
    displayPlaylist();
}

// Event listeners for real-time updates
document.getElementById("anniversary-date").addEventListener("change", function() {
    updateDaysTogether();
    saveData();
});

// Firebase Authentication Functions
async function firebaseLogin(partner) {
    const email = document.getElementById(`email${partner}`).value;
    const password = document.getElementById(`password${partner}`).value;

    if (!email || !password) {
        alert("Please enter both email and password.");
        return;
    }

    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        currentPartner = partner;
        // Trigger kissing animation
        const partner1 = document.getElementById("login-partner1");
        const partner2 = document.getElementById("login-partner2");
        partner1.classList.add("kissing");
        partner2.classList.add("kissing");

        // Wait for animation to complete before logging in
        setTimeout(() => {
            const partnerName = partner === 1 ? "Rahul" : "Ramiyaa";
            alert(`💕 Welcome back to your Love Universe, ${partnerName}! 💕`);
        }, 1500);
    } catch (error) {
        console.error("Login error:", error);
        alert("Login failed: " + error.message);
    }
}

function showRegister() {
    showSection("register");
}

async function firebaseRegister() {
    const email = document.getElementById("register-email").value;
    const password = document.getElementById("register-password").value;
    const confirmPassword = document.getElementById("confirm-password").value;

    if (!email || !password || !confirmPassword) {
        alert("Please fill in all fields.");
        return;
    }

    if (password !== confirmPassword) {
        alert("Passwords do not match.");
        return;
    }

    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Initialize user data in Firestore
        await initializeUserData(userCredential.user.uid);
        alert("Account created successfully! Welcome to your Love Universe! 💕");
        showSection("login");
    } catch (error) {
        console.error("Registration error:", error);
        alert("Registration failed: " + error.message);
    }
}

async function initializeUserData(user) {
    const userDocRef = doc(db, "users", user.uid);
    await setDoc(userDocRef, {
        email: user.email,
        partner1: "",
        partner2: "",
        anniversary: "",
        meeting: "",
        meetingNote: "",
        partnerUid: null,
        createdAt: new Date()
    });
}

function updatePartnerDisplay() {
    if (currentUser) {
        document.getElementById("current-partner-display").textContent = `Logged in as: ${currentUser.email}`;
    }
}

async function logout() {
    try {
        await signOut(auth);
        showSection("login");
        // Clear the fields for the current partner
        if (currentPartner) {
            document.getElementById(`email${currentPartner}`).value = "";
            document.getElementById(`password${currentPartner}`).value = "";
        }
        alert("Logged out successfully!");
    } catch (error) {
        console.error("Logout error:", error);
        alert("Logout failed: " + error.message);
    }
}

// Event listeners for real-time updates
document.getElementById("anniversary-date").addEventListener("change", function() {
    updateDaysTogether();
    saveUserDataToFirestore();
});

document.getElementById("meeting-date").addEventListener("change", saveUserDataToFirestore);
document.getElementById("meeting-note").addEventListener("input", saveUserDataToFirestore);
document.getElementById("partner1").addEventListener("input", saveUserDataToFirestore);
document.getElementById("partner2").addEventListener("input", saveUserDataToFirestore);

// Side Menu Functions
function toggleSideMenu() {
    const sideMenu = document.getElementById("sideMenu");
    const overlay = document.getElementById("sideMenuOverlay");

    if (sideMenu.classList.contains("open")) {
        sideMenu.classList.remove("open");
        overlay.classList.remove("active");
    } else {
        sideMenu.classList.add("open");
        overlay.classList.add("active");
    }
}

// Mood Tracker Functions
let moodHistory = [];

function setMood(mood) {
    // Remove selected class from all buttons
    document.querySelectorAll(".mood-buttons button").forEach(btn => {
        btn.classList.remove("selected");
    });

    // Add selected class to clicked button
    event.target.classList.add("selected");

    // Store current mood
    currentMood = mood;
}

function saveMood() {
    const note = document.getElementById("mood-note").value.trim();
    if (currentMood) {
        const moodEntry = {
            id: Date.now(),
            mood: currentMood,
            note: note,
            date: new Date().toLocaleString()
        };
        moodHistory.push(moodEntry);
        document.getElementById("mood-note").value = "";
        displayMoodHistory();
        saveData();
    } else {
        alert("Please select a mood first!");
    }
}

function displayMoodHistory() {
    const historyDiv = document.getElementById("mood-history");
    historyDiv.innerHTML = "<h3>Your Mood History</h3>";

    moodHistory.slice(-10).reverse().forEach(entry => {
        const moodItem = document.createElement("div");
        moodItem.className = "mood-item";
        moodItem.innerHTML = `
            <div class="mood-entry">
                <span class="mood-emoji">${entry.mood}</span>
                <span class="mood-date">${entry.date}</span>
                ${entry.note ? `<p class="mood-note-text">${entry.note}</p>` : ""}
            </div>
        `;
        historyDiv.appendChild(moodItem);
    });
}

// Love Reminders Functions
let reminders = [];

function addReminder() {
    const title = document.getElementById("reminder-title").value.trim();
    const time = document.getElementById("reminder-time").value;
    const message = document.getElementById("reminder-message").value.trim();

    if (title && time) {
        const reminder = {
            id: Date.now(),
            title: title,
            time: new Date(time),
            message: message,
            completed: false
        };
        reminders.push(reminder);

        // Clear form
        document.getElementById("reminder-title").value = "";
        document.getElementById("reminder-time").value = "";
        document.getElementById("reminder-message").value = "";

        displayReminders();
        saveData();
        scheduleReminder(reminder);
    } else {
        alert("Please fill in the title and time!");
    }
}

function displayReminders() {
    const list = document.getElementById("reminders-list");
    list.innerHTML = "";

    reminders.forEach(reminder => {
        const reminderItem = document.createElement("div");
        reminderItem.className = `reminder-item ${reminder.completed ? "completed" : ""}`;
        reminderItem.innerHTML = `
            <h4>${reminder.title}</h4>
            <p><strong>Time:</strong> ${reminder.time.toLocaleString()}</p>
            ${reminder.message ? `<p><strong>Message:</strong> ${reminder.message}</p>` : ""}
            <button onclick="toggleReminder(${reminder.id})">${reminder.completed ? "Mark Incomplete" : "Mark Complete"}</button>
            <button onclick="deleteReminder(${reminder.id})" style="background: var(--dark-pink);">Delete</button>
        `;
        list.appendChild(reminderItem);
    });
}

function toggleReminder(id) {
    const reminder = reminders.find(r => r.id === id);
    if (reminder) {
        reminder.completed = !reminder.completed;
        displayReminders();
        saveData();
    }
}

function deleteReminder(id) {
    reminders = reminders.filter(r => r.id !== id);
    displayReminders();
    saveData();
}

function scheduleReminder(reminder) {
    const now = new Date();
    const timeDiff = reminder.time - now;

    if (timeDiff > 0) {
        setTimeout(() => {
            showNotification(reminder);
        }, timeDiff);
    }
}

function showNotification(reminder) {
    if (Notification.permission === "granted") {
        new Notification(`💕 Love Reminder: ${reminder.title}`, {
            body: reminder.message || "Time for some love!",
            icon: "💖"
        });
    } else {
        alert(`💕 Love Reminder: ${reminder.title}\n${reminder.message || "Time for some love!"}`);
    }
}

// Relationship Goals Functions
let goals = [];

function addGoal() {
    const title = document.getElementById("goal-title").value.trim();
    const description = document.getElementById("goal-description").value.trim();
    const deadline = document.getElementById("goal-deadline").value;

    if (title) {
        const goal = {
            id: Date.now(),
            title: title,
            description: description,
            deadline: deadline ? new Date(deadline) : null,
            completed: false,
            created: new Date()
        };
        goals.push(goal);

        // Clear form
        document.getElementById("goal-title").value = "";
        document.getElementById("goal-description").value = "";
        document.getElementById("goal-deadline").value = "";

        displayGoals();
        saveData();
    }
}

function displayGoals() {
    const list = document.getElementById("goals-list");
    list.innerHTML = "";

    goals.forEach(goal => {
        const goalItem = document.createElement("div");
        goalItem.className = `goal-item ${goal.completed ? "completed" : ""}`;
        goalItem.innerHTML = `
            <h4>${goal.title}</h4>
            ${goal.description ? `<p>${goal.description}</p>` : ""}
            ${goal.deadline ? `<p><strong>Deadline:</strong> ${goal.deadline.toLocaleDateString()}</p>` : ""}
            <p><strong>Created:</strong> ${goal.created.toLocaleDateString()}</p>
            <button onclick="toggleGoal(${goal.id})">${goal.completed ? "Mark Incomplete" : "Mark Complete"}</button>
            <button onclick="deleteGoal(${goal.id})" style="background: var(--dark-pink);">Delete</button>
        `;
        list.appendChild(goalItem);
    });
}

function toggleGoal(id) {
    const goal = goals.find(g => g.id === id);
    if (goal) {
        goal.completed = !goal.completed;
        displayGoals();
        saveData();
    }
}

function deleteGoal(id) {
    goals = goals.filter(g => g.id !== id);
    displayGoals();
    saveData();
}

// Playlist Functions
let playlist = [];

function addSong() {
    const title = document.getElementById("song-title").value.trim();
    const artist = document.getElementById("song-artist").value.trim();
    const url = document.getElementById("song-url").value.trim();

    if (title && artist) {
        const song = {
            id: Date.now(),
            title: title,
            artist: artist,
            url: url,
            added: new Date()
        };
        playlist.push(song);

        // Clear form
        document.getElementById("song-title").value = "";
        document.getElementById("song-artist").value = "";
        document.getElementById("song-url").value = "";

        displayPlaylist();
        saveData();
    }
}

function displayPlaylist() {
    const container = document.getElementById("playlist-container");
    container.innerHTML = "";

    playlist.forEach(song => {
        const songItem = document.createElement("div");
        songItem.className = "song-item";
        songItem.innerHTML = `
            <div class="song-info">
                <h4>${song.title}</h4>
                <p><strong>By:</strong> ${song.artist}</p>
                <p><strong>Added:</strong> ${song.added.toLocaleDateString()}</p>
            </div>
            <div class="song-controls">
                ${song.url ? `<button onclick="openSong("${song.url}")">🎵 Play</button>` : ""}
                <button onclick="deleteSong(${song.id})" style="background: var(--dark-pink);">Delete</button>
            </div>
        `;
        container.appendChild(songItem);
    });
}

function openSong(url) {
    window.open(url, "_blank");
}

function deleteSong(id) {
    playlist = playlist.filter(s => s.id !== id);
    displayPlaylist();
    saveData();
}

// Enhanced Data Persistence
function saveData() {
    localStorage.setItem("romanticApp_letters", JSON.stringify(letters));
    localStorage.setItem("romanticApp_jarNotes", JSON.stringify(jarNotes));
    localStorage.setItem("romanticApp_photos", JSON.stringify(photos));
    localStorage.setItem("romanticApp_voiceNotes", JSON.stringify(recordedAudio));
    localStorage.setItem("romanticApp_moodHistory", JSON.stringify(moodHistory));
    localStorage.setItem("romanticApp_reminders", JSON.stringify(reminders));
    localStorage.setItem("romanticApp_goals", JSON.stringify(goals));
    localStorage.setItem("romanticApp_playlist", JSON.stringify(playlist));
    localStorage.setItem("romanticApp_partner1", document.getElementById("partner1").value);
    localStorage.setItem("romanticApp_partner2", document.getElementById("partner2").value);
    localStorage.setItem("romanticApp_anniversary", document.getElementById("anniversary-date").value);
    localStorage.setItem("romanticApp_meeting", document.getElementById("meeting-date").value);
    localStorage.setItem("romanticApp_meetingNote", document.getElementById("meeting-note").value);
    saveLoginStatus();
}

function loadData() {
    letters = JSON.parse(localStorage.getItem("romanticApp_letters")) || [];
    jarNotes = JSON.parse(localStorage.getItem("romanticApp_jarNotes")) || [];
    photos = JSON.parse(localStorage.getItem("romanticApp_photos")) || [];
    recordedAudio = JSON.parse(localStorage.getItem("romanticApp_voiceNotes")) || [];
    moodHistory = JSON.parse(localStorage.getItem("romanticApp_moodHistory")) || [];
    reminders = JSON.parse(localStorage.getItem("romanticApp_reminders")) || [];
    goals = JSON.parse(localStorage.getItem("romanticApp_goals")) || [];
    playlist = JSON.parse(localStorage.getItem("romanticApp_playlist")) || [];

    // Convert date strings back to Date objects
    reminders.forEach(reminder => {
        reminder.time = new Date(reminder.time);
    });
    goals.forEach(goal => {
        if (goal.deadline) goal.deadline = new Date(goal.deadline);
        goal.created = new Date(goal.created);
    });
    playlist.forEach(song => {
        song.added = new Date(song.added);
    });

    document.getElementById("partner1").value = localStorage.getItem("romanticApp_partner1") || "";
    document.getElementById("partner2").value = localStorage.getItem("romanticApp_partner2") || "";
    document.getElementById("anniversary-date").value = localStorage.getItem("romanticApp_anniversary") || "";
    document.getElementById("meeting-date").value = localStorage.getItem("romanticApp_meeting") || "";
    document.getElementById("meeting-note").value = localStorage.getItem("romanticApp_meetingNote") || "";

    displayLetters();
    displayJarContents();
    displayPhotos();
    displayVoiceNotes();
    displayMoodHistory();
    displayReminders();
    displayGoals();
    displayPlaylist();
}

// Request notification permission
if ("Notification" in window) {
    Notification.requestPermission();
}

// Dynamic floating hearts animation
function createFloatingHearts() {
    const container = document.body;
    const hearts = ["💖", "💕", "💗", "💓", "💘", "💞", "💝"];

    setInterval(() => {
        if (Math.random() > 0.7) { // 30% chance to create a heart
            const heart = document.createElement("div");
            heart.textContent = hearts[Math.floor(Math.random() * hearts.length)];
            heart.style.position = "fixed";
            heart.style.left = Math.random() * 100 + "vw";
            heart.style.top = "100vh";
            heart.style.fontSize = (Math.random() * 20 + 20) + "px";
            heart.style.pointerEvents = "none";
            heart.style.zIndex = "-1";
            heart.style.animation = `floatUp ${Math.random() * 5 + 5}s linear forwards`;

            container.appendChild(heart);

            setTimeout(() => {
                heart.remove();
            }, 10000);
        }
    }, 1000);
}

// Firestore Functions
async function savePhotoToFirestore(photo) {
    if (!currentUser) return;
    try {
        const photosRef = collection(db, "users", currentUser.uid, "photos");
        await addDoc(photosRef, {
            ...photo,
            timestamp: new Date()
        });
        loadPhotosFromFirestore();
    } catch (error) {
        console.error("Error saving photo:", error);
    }
}

async function saveLetterToFirestore(letter) {
    if (!currentUser) return;
    try {
        const lettersRef = collection(db, "users", currentUser.uid, "letters");
        await addDoc(lettersRef, letter);
        loadLettersFromFirestore();
    } catch (error) {
        console.error("Error saving letter:", error);
    }
}

async function saveJarNoteToFirestore(jarNote) {
    if (!currentUser) return;
    try {
        const jarNotesRef = collection(db, "users", currentUser.uid, "jarNotes");
        await addDoc(jarNotesRef, jarNote);
        loadJarNotesFromFirestore();
    } catch (error) {
        console.error("Error saving jar note:", error);
    }
}

async function saveUserDataToFirestore() {
    if (!currentUser) return;
    try {
        const userDocRef = doc(db, "users", currentUser.uid);
        await updateDoc(userDocRef, {
            partner1: document.getElementById("partner1").value,
            partner2: document.getElementById("partner2").value,
            anniversary: document.getElementById("anniversary-date").value,
            meeting: document.getElementById("meeting-date").value,
            meetingNote: document.getElementById("meeting-note").value,
            updatedAt: new Date()
        });
    } catch (error) {
        console.error("Error saving user data:", error);
    }
}

async function loadUserData() {
    if (!currentUser) return;
    try {
        const userDocRef = doc(db, "users", currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
            const data = userDoc.data();
            document.getElementById("partner1").value = data.partner1 || "";
            document.getElementById("partner2").value = data.partner2 || "";
            document.getElementById("anniversary-date").value = data.anniversary || "";
            document.getElementById("meeting-date").value = data.meeting || "";
            document.getElementById("meeting-note").value = data.meetingNote || "";
            partnerUid = data.partnerUid || null;
            updateDaysTogether();
            updateCountdown();
        }
        loadPhotosFromFirestore();
        loadLettersFromFirestore();
        loadJarNotesFromFirestore();
    } catch (error) {
        console.error("Error loading user data:", error);
    }
}

async function loadPhotosFromFirestore() {
    if (!currentUser) return;
    try {
        const photosRef = collection(db, "users", currentUser.uid, "photos");
        const q = query(photosRef, orderBy("timestamp", "desc"));
        const querySnapshot = await getDocs(q);
        photos = [];
        querySnapshot.forEach((doc) => {
            photos.push({ id: doc.id, ...doc.data() });
        });
        displayPhotos();
    } catch (error) {
        console.error("Error loading photos:", error);
    }
}

async function loadLettersFromFirestore() {
    if (!currentUser) return;
    try {
        const lettersRef = collection(db, "users", currentUser.uid, "letters");
        const q = query(lettersRef, orderBy("timestamp", "desc"));
        const querySnapshot = await getDocs(q);
        letters = [];
        querySnapshot.forEach((doc) => {
            letters.push({ id: doc.id, ...doc.data() });
        });
        displayLetters();
    } catch (error) {
        console.error("Error loading letters:", error);
    }
}

async function loadJarNotesFromFirestore() {
    if (!currentUser) return;
    try {
        const jarNotesRef = collection(db, "users", currentUser.uid, "jarNotes");
        const q = query(jarNotesRef, orderBy("timestamp", "desc"));
        const querySnapshot = await getDocs(q);
        jarNotes = [];
        querySnapshot.forEach((doc) => {
            jarNotes.push({ id: doc.id, ...doc.data() });
        });
        displayJarContents();
    } catch (error) {
        console.error("Error loading jar notes:", error);
    }
}

async function loadAffectionMessages() {
    if (!currentUser) return;
    try {
        const affectionRef = collection(db, "users", currentUser.uid, "affection");
        const q = query(affectionRef, orderBy("timestamp", "desc"), limit(10));
        const querySnapshot = await getDocs(q);
        affectionMessages = [];
        querySnapshot.forEach((doc) => {
            affectionMessages.push({ id: doc.id, ...doc.data() });
        });
    } catch (error) {
        console.error("Error loading affection messages:", error);
    }
}

async function checkForNewAffection() {
    if (!currentUser) return;
    try {
        const affectionRef = collection(db, "users", currentUser.uid, "affection");
        const q = query(affectionRef, orderBy("timestamp", "desc"), limit(1));
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
            const latestMessage = querySnapshot.docs[0].data();
            const messageTime = latestMessage.timestamp.toDate();
            const now = new Date();
            const diff = now - messageTime;
            if (diff < 2000) { // Within last 2 seconds
                showAffectionMessage(latestMessage);
            }
        }
    } catch (error) {
        console.error("Error checking for new affection:", error);
    }
}

function showAffectionMessage(message) {
    const display = document.getElementById("affection-display");
    display.innerHTML = message.type === "hug" ? "🤗 You received a warm hug! 🤗" : "💋 You received a sweet kiss! 💋";
    display.classList.add("floating-hearts");
    setTimeout(() => {
        display.innerHTML = "";
        display.classList.remove("floating-hearts");
    }, 5000);
}

// Update virtual affection functions to save to partner's Firestore collection
async function sendHug() {
    const avatar1 = document.getElementById("avatar1");
    const avatar2 = document.getElementById("avatar2");
    const display = document.getElementById("affection-display");

    avatar1.classList.add("hugging");
    avatar2.classList.add("hugging");
    display.innerHTML = "🤗 Sending a warm hug! 🤗";
    display.classList.add("floating-hearts");

    // Save affection to partner's Firestore collection
    if (currentUser && partnerUid) {
        try {
            const affectionRef = collection(db, "users", partnerUid, "affection");
            await addDoc(affectionRef, {
                type: "hug",
                timestamp: new Date(),
                from: currentUser.email
            });
        } catch (error) {
            console.error("Error sending hug:", error);
        }
    } else {
        alert("Please link your partner first to send affection!");
    }

    setTimeout(() => {
        avatar1.classList.remove("hugging");
        avatar2.classList.remove("hugging");
        display.innerHTML = "";
        display.classList.remove("floating-hearts");
    }, 3000);
}

async function sendKiss() {
    const avatar1 = document.getElementById("avatar1");
    const avatar2 = document.getElementById("avatar2");
    const display = document.getElementById("affection-display");

    avatar1.classList.add("kissing");
    avatar2.classList.add("kissing");
    display.innerHTML = "💋 Sending a sweet kiss! 💋";
    display.classList.add("floating-hearts");

    // Save affection to partner's Firestore collection
    if (currentUser && partnerUid) {
        try {
            const affectionRef = collection(db, "users", partnerUid, "affection");
            await addDoc(affectionRef, {
                type: "kiss",
                timestamp: new Date(),
                from: currentUser.email
            });
        } catch (error) {
            console.error("Error sending kiss:", error);
        }
    } else {
        alert("Please link your partner first to send affection!");
    }

    setTimeout(() => {
        avatar1.classList.remove("kissing");
        avatar2.classList.remove("kissing");
        display.innerHTML = "";
        display.classList.remove("floating-hearts");
    }, 3000);
}

// Add CSS animation for floating hearts
const style = document.createElement("style");
style.textContent = `
    @keyframes floatUp {
        to {
            transform: translateY(-100vh) rotate(360deg);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Partner Linking Function
async function linkPartner() {
    const partnerEmail = document.getElementById("partner-email").value.trim();
    if (!partnerEmail) {
        alert("Please enter your partner's email.");
        return;
    }

    if (!currentUser) {
        alert("Please login first.");
        return;
    }

    try {
        // Query for user with the given email
        const usersRef = collection(db, "users");
        const q = query(usersRef, where("email", "==", partnerEmail));
        const querySnapshot = await getDocs(q);

        if (querySnapshot.empty) {
            alert("Partner not found. Make sure they have created an account.");
            return;
        }

        const partnerDoc = querySnapshot.docs[0];
        const partnerUid = partnerDoc.id;

        if (partnerUid === currentUser.uid) {
            alert("You cannot link to yourself!");
            return;
        }

        // Update current user's document with partner's UID
        const userDocRef = doc(db, "users", currentUser.uid);
        await updateDoc(userDocRef, {
            partnerUid: partnerUid,
            updatedAt: new Date()
        });

        // Update partner's document with current user's UID
        const partnerDocRef = doc(db, "users", partnerUid);
        await updateDoc(partnerDocRef, {
            partnerUid: currentUser.uid,
            updatedAt: new Date()
        });

        // Set global partnerUid
        partnerUid = partnerUid;

        alert("Partner linked successfully! 💕");
        document.getElementById("partner-email").value = "";

    } catch (error) {
        console.error("Error linking partner:", error);
        alert("Error linking partner: " + error.message);
    }
}

// Expose functions to global window object for onclick events
window.toggleSideMenu = toggleSideMenu;
window.showSection = showSection;
window.logout = logout;
window.firebaseLogin = firebaseLogin;
window.showRegister = showRegister;
window.firebaseRegister = firebaseRegister;
window.saveLetter = saveLetter;
window.sendHug = sendHug;
window.sendKiss = sendKiss;
window.addToJar = addToJar;
window.setMood = setMood;
window.saveMood = saveMood;
window.addReminder = addReminder;
window.addGoal = addGoal;
window.addSong = addSong;
window.openSong = openSong;
window.deleteSong = deleteSong;
window.toggleReminder = toggleReminder;
window.deleteReminder = deleteReminder;
window.toggleGoal = toggleGoal;
window.deleteGoal = deleteGoal;
window.linkPartner = linkPartner;
