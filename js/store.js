// store.js
// Handles reading/writing to Node.js Backend API

class Store {
    constructor() {
        this.API_URL = '/api'; // Using relative path since it's served from same server
        this.data = {
            tasks: [],
            completedCount: 0,
            missedCount: 0
        };
        this.settings = {
            openaiKey: '',
            workStart: '09:00',
            workEnd: '18:00'
        };
    }

    async init() {
        await Promise.all([this.fetchSettings(), this.fetchTasks()]);
        document.dispatchEvent(new CustomEvent('storeUpdated'));
    }

    async fetchTasks() {
        try {
            const res = await fetch(`${this.API_URL}/tasks`);
            const tasks = await res.json();
            this.data.tasks = tasks;
            this.data.completedCount = tasks.filter(t => t.status === 'completed').length;
        } catch (error) {
            console.error('Failed to fetch tasks:', error);
        }
    }

    async fetchSettings() {
        try {
            const res = await fetch(`${this.API_URL}/settings`);
            const settings = await res.json();
            this.settings = { ...this.settings, ...settings };
        } catch (error) {
            console.error('Failed to fetch settings:', error);
        }
    }

    async saveSettings(settings) {
        this.settings = { ...this.settings, ...settings };
        try {
            await fetch(`${this.API_URL}/settings`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(this.settings)
            });
            document.dispatchEvent(new CustomEvent('settingsUpdated'));
        } catch (error) {
            console.error('Failed to save settings:', error);
        }
    }

    getTasks() {
        return this.data.tasks;
    }

    async addTask(task) {
        const newTask = {
            id: Date.now().toString(),
            createdAt: new Date().toISOString(),
            status: 'pending',
            ...task
        };
        this.data.tasks.push(newTask);
        document.dispatchEvent(new CustomEvent('storeUpdated'));

        try {
            await fetch(`${this.API_URL}/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTask)
            });
        } catch (error) {
            console.error('Failed to add task:', error);
        }
        return newTask;
    }

    async updateTask(id, updates) {
        const index = this.data.tasks.findIndex(t => t.id === id);
        if (index !== -1) {
            this.data.tasks[index] = { ...this.data.tasks[index], ...updates };
            document.dispatchEvent(new CustomEvent('storeUpdated'));

            try {
                await fetch(`${this.API_URL}/tasks/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updates)
                });
            } catch (error) {
                console.error('Failed to update task:', error);
            }
        }
    }

    async deleteTask(id) {
        this.data.tasks = this.data.tasks.filter(t => t.id !== id);
        document.dispatchEvent(new CustomEvent('storeUpdated'));

        try {
            await fetch(`${this.API_URL}/tasks/${id}`, { method: 'DELETE' });
        } catch (error) {
            console.error('Failed to delete task:', error);
        }
    }

    async toggleTaskStatus(id) {
        const task = this.data.tasks.find(t => t.id === id);
        if (task) {
            const newStatus = task.status === 'completed' ? 'pending' : 'completed';
            
            // Optimistic update
            task.status = newStatus;
            if (newStatus === 'completed') {
                this.data.completedCount += 1;
            } else {
                this.data.completedCount = Math.max(0, this.data.completedCount - 1);
            }
            document.dispatchEvent(new CustomEvent('storeUpdated'));

            try {
                await fetch(`${this.API_URL}/tasks/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: newStatus })
                });
            } catch (error) {
                console.error('Failed to update status:', error);
            }
        }
    }
}

// Global instance
window.store = new Store();
// Will be initialized in app.js or ui.js
