// nlp.js
// Handles parsing natural language inputs into structured tasks

class NLPProcessor {
    constructor() {
        // We can access store.settings.openaiKey here if needed
    }

    /**
     * Parses a natural language string into a task object.
     * Starts with a simple Regex/Keyword parser, can be expanded to LLM call.
     */
    async parseTask(input) {
        // If an API key is provided, we could make a fetch call to OpenAI here.
        // For now, we use local deterministic parsing.
        
        let title = input;
        let priority = 'medium';
        let category = 'work';
        let duration = 60; // default 60 mins
        let deadline = null;

        const lowerInput = input.toLowerCase();

        // Priority detection
        if (lowerInput.includes('urgent')) priority = 'urgent';
        else if (lowerInput.includes('high priority')) priority = 'high';
        else if (lowerInput.includes('low priority')) priority = 'low';

        // Category detection
        if (lowerInput.includes('study') || lowerInput.includes('learn')) category = 'learning';
        else if (lowerInput.includes('personal') || lowerInput.includes('home')) category = 'personal';
        else if (lowerInput.includes('project')) category = 'project';

        // Basic Time extraction (e.g. "by friday", "tomorrow")
        const today = new Date();
        if (lowerInput.includes('tomorrow')) {
            const tmw = new Date(today);
            tmw.setDate(tmw.getDate() + 1);
            tmw.setHours(17, 0, 0); // Default to 5 PM
            deadline = tmw.toISOString();
        } else if (lowerInput.includes('tonight')) {
            const tonight = new Date(today);
            tonight.setHours(21, 0, 0);
            deadline = tonight.toISOString();
        } else if (lowerInput.includes('friday')) {
            // simple friday detection for demonstration
            const fri = new Date(today);
            const daysUntilFrag = (5 - today.getDay() + 7) % 7 || 7;
            fri.setDate(fri.getDate() + daysUntilFrag);
            fri.setHours(17, 0, 0);
            deadline = fri.toISOString();
        }

        return {
            title,
            priority,
            category,
            duration,
            deadline
        };
    }
}

window.nlp = new NLPProcessor();
