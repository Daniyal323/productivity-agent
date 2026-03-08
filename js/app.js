// app.js
// Main entry point

// App initializes via UI.js on DOMContentLoaded.
window.addEventListener('DOMContentLoaded', async () => {
    // Initialize data from backend first
    await window.store.init();
    // Then initialize the UI
    window.ui = new UI();

    if ('Notification' in window) {
        if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }
    }
});

function sendNotification(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, { body });
    }
}

// Example: Focus Timer Logic
let focusTimer = null;
let timeLeft = 25 * 60; // 25 mins
const timerDisplay = document.getElementById('focus-timer');
const startBtn = document.getElementById('start-focus-btn');
const stopBtn = document.getElementById('stop-focus-btn');

startBtn.addEventListener('click', () => {
    startBtn.style.display = 'none';
    stopBtn.style.display = 'block';
    
    focusTimer = setInterval(() => {
        timeLeft--;
        const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
        const s = (timeLeft % 60).toString().padStart(2, '0');
        timerDisplay.textContent = `${m}:${s}`;
        
        if (timeLeft <= 0) {
            clearInterval(focusTimer);
            sendNotification('Focus Session Complete!', 'Time for a short break.');
            stopBtn.style.display = 'none';
            startBtn.style.display = 'block';
            startBtn.textContent = 'Start New Session';
            timeLeft = 25 * 60;
        }
    }, 1000);
});

stopBtn.addEventListener('click', () => {
    clearInterval(focusTimer);
    startBtn.style.display = 'block';
    stopBtn.style.display = 'none';
    const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const s = (timeLeft % 60).toString().padStart(2, '0');
    timerDisplay.textContent = `${m}:${s}`;
});
