// scheduler.js
// Logic for timetable generation

class Scheduler {
    constructor() {}

    /**
     * Generates a daily schedule based on active tasks and work hours.
     */
    generateDailySchedule(tasks, settings) {
        const pendingTasks = tasks.filter(t => t.status !== 'completed');
        
        // Sort by priority and deadline
        const priorityWeight = { 'urgent': 4, 'high': 3, 'medium': 2, 'low': 1 };
        
        pendingTasks.sort((a, b) => {
            // 1. Sort by Priority
            if (priorityWeight[a.priority] !== priorityWeight[b.priority]) {
                return priorityWeight[b.priority] - priorityWeight[a.priority];
            }
            // 2. Sort by Deadline (if exists)
            if (a.deadline && b.deadline) {
                return new Date(a.deadline) - new Date(b.deadline);
            }
            if (a.deadline) return -1;
            if (b.deadline) return 1;
            
            return 0;
        });

        // Separate tasks by time bounds
        const workTasks = pendingTasks.filter(t => t.category === 'work' || t.category === 'project');
        const personalTasks = pendingTasks.filter(t => t.category === 'personal' || t.category === 'learning');

        const schedule = [];
        
        // 1. Schedule Work Tasks (e.g. 09:00 to 18:00)
        let workTime = new Date();
        const [wStartH, wStartM] = settings.workStart.split(':').map(Number);
        workTime.setHours(wStartH, wStartM, 0, 0);
        
        for (const task of workTasks) {
            const startStr = this.formatTime(workTime);
            const durationMins = parseInt(task.duration) || 60;
            workTime.setMinutes(workTime.getMinutes() + durationMins);
            const endStr = this.formatTime(workTime);
            
            schedule.push({ task, startTime: startStr, endTime: endStr, timeLabel: `${startStr} – ${endStr}` });
        }

        // 2. Schedule Personal Tasks (e.g. 19:00 onwards)
        let personalTime = new Date();
        personalTime.setHours(19, 0, 0, 0); // Hardcoded 7 PM as requested, can be made dynamic later

        for (const task of personalTasks) {
            const startStr = this.formatTime(personalTime);
            const durationMins = parseInt(task.duration) || 60;
            personalTime.setMinutes(personalTime.getMinutes() + durationMins);
            const endStr = this.formatTime(personalTime);
            
            schedule.push({ task, startTime: startStr, endTime: endStr, timeLabel: `${startStr} – ${endStr}` });
        }

        return schedule;
    }

    formatTime(date) {
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    }
}

window.scheduler = new Scheduler();
