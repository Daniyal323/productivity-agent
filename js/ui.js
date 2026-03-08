// ui.js
// DOM manipulation and rendering

class UI {
    constructor() {
        this.store = window.store;
        this.scheduler = window.scheduler;
        this.nlp = window.nlp;

        // Elements
        this.navLinks = document.querySelectorAll('.nav-links li');
        this.views = document.querySelectorAll('.view-section');
        
        // Modal
        this.taskModal = document.getElementById('task-modal');
        this.taskForm = document.getElementById('task-form');
        this.addTaskBtn = document.getElementById('add-task-btn');
        this.closeModalBtn = document.getElementById('close-modal-btn');
        
        // Settings Modal
        this.settingsModal = document.getElementById('settings-modal');
        this.settingsBtn = document.getElementById('settings-btn');
        this.closeSettingsBtn = document.getElementById('close-settings-btn');
        this.settingsForm = document.getElementById('settings-form');

        // NLP & Voice Input
        this.aiInput = document.getElementById('ai-task-input');
        this.aiSubmitBtn = document.getElementById('ai-submit-btn');
        this.voiceBtn = document.getElementById('voice-btn');
        this.recognition = null;
        this.setupVoiceRecognition();

        // Date
        document.getElementById('date-text').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

        this.initEventListeners();
        this.renderAll();
    }

    initEventListeners() {
        // Navigation Navigation
        this.navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const view = e.currentTarget.dataset.view;
                this.switchView(view);
            });
        });

        // Store updates re-render
        document.addEventListener('storeUpdated', () => this.renderAll());
        document.addEventListener('settingsUpdated', () => this.renderAll());

        // Modals
        this.addTaskBtn.addEventListener('click', () => this.openTaskModal());
        this.closeModalBtn.addEventListener('click', () => this.closeTaskModal());
        this.taskForm.addEventListener('submit', (e) => this.handleTaskSubmit(e));
        
        this.settingsBtn.addEventListener('click', () => this.openSettingsModal());
        this.closeSettingsBtn.addEventListener('click', () => this.closeSettingsModal());
        this.settingsForm.addEventListener('submit', (e) => this.handleSettingsSubmit(e));

        // NLP & Voice Input
        this.aiSubmitBtn.addEventListener('click', () => this.handleNLPInput());
        this.aiInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleNLPInput();
        });
        
        if (this.voiceBtn) {
            this.voiceBtn.addEventListener('click', () => this.toggleVoiceRecording());
        }
    }

    switchView(viewId) {
        this.navLinks.forEach(l => l.classList.remove('active'));
        document.querySelector(`.nav-links li[data-view="${viewId}"]`).classList.add('active');

        this.views.forEach(v => v.classList.remove('active'));
        document.getElementById(`view-${viewId}`).classList.add('active');
    }

    // Modal Logic
    openTaskModal() {
        this.taskModal.style.display = 'flex';
    }
    
    closeTaskModal() {
        this.taskModal.style.display = 'none';
        this.taskForm.reset();
    }

    handleTaskSubmit(e) {
        e.preventDefault();
        const newTask = {
            title: document.getElementById('task-title').value,
            priority: document.getElementById('task-priority').value,
            deadline: document.getElementById('task-deadline').value || null,
            duration: parseInt(document.getElementById('task-duration').value),
            category: document.getElementById('task-category').value
        };
        this.store.addTask(newTask);
        this.closeTaskModal();
    }

    openSettingsModal() {
        const settings = this.store.settings;
        document.getElementById('openai-api-key').value = settings.openaiKey;
        document.getElementById('work-start').value = settings.workStart;
        document.getElementById('work-end').value = settings.workEnd;
        this.settingsModal.style.display = 'flex';
    }

    closeSettingsModal() {
        this.settingsModal.style.display = 'none';
    }

    handleSettingsSubmit(e) {
        e.preventDefault();
        this.store.saveSettings({
            openaiKey: document.getElementById('openai-api-key').value,
            workStart: document.getElementById('work-start').value,
            workEnd: document.getElementById('work-end').value
        });
        this.closeSettingsModal();
    }

    async handleNLPInput(text = null) {
        const inputText = text || this.aiInput.value.trim();
        if (!inputText) return;
        
        // Show loading state
        this.aiInput.disabled = true;
        this.aiInput.value = 'Parsing... ' + inputText;
        
        const parsedTask = await this.nlp.parseTask(inputText);
        await this.store.addTask(parsedTask);
        
        this.aiInput.value = '';
        this.aiInput.disabled = false;
        this.aiInput.focus();
    }

    // Voice Recognition Logic
    setupVoiceRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.lang = 'en-US';
            this.recognition.interimResults = false;

            this.recognition.onstart = () => {
                this.voiceBtn.classList.add('recording');
                this.aiInput.placeholder = "Listening...";
            };

            this.recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                this.aiInput.value = transcript;
                this.handleNLPInput(transcript);
            };

            this.recognition.onerror = (event) => {
                console.error('Speech recognition error', event.error);
                this.stopVoiceRecording();
            };

            this.recognition.onend = () => {
                this.stopVoiceRecording();
            };
        } else {
            console.warn("Speech Recognition API not supported in this browser.");
            if(this.voiceBtn) this.voiceBtn.style.display = 'none';
        }
    }

    toggleVoiceRecording() {
        if (!this.recognition) return;
        
        if (this.voiceBtn.classList.contains('recording')) {
            this.recognition.stop();
        } else {
            try {
                this.recognition.start();
            } catch (e) {
                console.error("Could not start recognition:", e);
            }
        }
    }
    
    stopVoiceRecording() {
        if (this.voiceBtn) {
            this.voiceBtn.classList.remove('recording');
        }
        if (this.aiInput) {
            this.aiInput.placeholder = "✨ Add a task or ask the AI... (e.g., 'Finish project by Friday')";
        }
    }

    // Rendering Logic
    renderAll() {
        const tasks = this.store.getTasks();
        this.renderStats();
        this.renderTaskList(tasks, 'priorities-list', 3); // Top 3 incomplete
        this.renderTaskList(tasks, 'all-tasks-list');
        this.renderSchedule(tasks);
    }

    renderStats() {
        const completed = this.store.data.completedCount;
        const total = this.store.data.tasks.length;
        const score = total > 0 ? Math.round((completed / total) * 100) : 0;
        
        document.getElementById('stat-completed').textContent = completed;
        document.getElementById('stat-score').textContent = `${score}%`;
    }

    renderTaskList(tasks, containerId, limit = null) {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = '';
        
        let displayTasks = [...tasks];
        
        // Specific logic for priorities list
        if (containerId === 'priorities-list') {
            displayTasks = displayTasks.filter(t => t.status !== 'completed');
            // simple sort by priority, maybe should use scheduler logic
        }

        if (limit) displayTasks = displayTasks.slice(0, limit);

        if (displayTasks.length === 0) {
            container.innerHTML = `<p style="color: var(--text-muted);">No tasks here.</p>`;
            return;
        }

        displayTasks.forEach(task => {
            const el = document.createElement('div');
            el.className = `task-item ${task.status === 'completed' ? 'completed' : ''}`;
            el.innerHTML = `
                <div class="task-checkbox" data-id="${task.id}">
                    ${task.status === 'completed' ? '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" width="14" height="14"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
                </div>
                <div class="task-content">
                    <div class="task-title">${this.escapeHTML(task.title)}</div>
                    <div class="task-meta">
                        <span class="priority-tag priority-${task.priority}">${task.priority}</span>
                        <span>${task.duration}m</span>
                        ${task.deadline ? `<span>⏰ ${new Date(task.deadline).toLocaleDateString()}</span>` : ''}
                    </div>
                </div>
                <button class="delete-btn" data-id="${task.id}" style="background:none;border:none;color:var(--text-muted);cursor:pointer;padding:8px;">&times;</button>
            `;

            el.querySelector('.task-checkbox').addEventListener('click', () => this.store.toggleTaskStatus(task.id));
            el.querySelector('.delete-btn').addEventListener('click', () => this.store.deleteTask(task.id));

            container.appendChild(el);
        });
    }

    renderSchedule(tasks) {
        const container = document.getElementById('daily-timeline');
        if (!container) return;
        
        container.innerHTML = '';
        const schedule = this.scheduler.generateDailySchedule(tasks, this.store.settings);

        if (schedule.length === 0) {
            container.innerHTML = `<p style="color: var(--text-muted);">Schedule is clear!</p>`;
            return;
        }

        schedule.forEach(slot => {
            const el = document.createElement('div');
            el.className = 'timeline-item';
            el.innerHTML = `
                <div class="timeline-time">${slot.timeLabel}</div>
                <div class="timeline-title">${this.escapeHTML(slot.task.title)}</div>
            `;
            container.appendChild(el);
        });
    }

    escapeHTML(str) {
        return str.replace(/[&<>'"]/g, tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag]));
    }
}
