import { db } from '../configs/db.js';

// GET /dashboard: 
// Returns the user’s schedule + all announcements where target_scope is 'all' or matches the student's team.
export const dashboard = async (req, res) => {
    const userId = req.user.id; // TODO: Get user ID from JWT token

    if (!email || !full_name || !role || !phone_number || tg_username ) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    try {
        const schedule = await db.query(
            'SELECT * FROM schedules WHERE user_id = $1',
            [userId]
        );

        // REVISION: Future-proofing to filter announcements by team or 'all'
        const announcements = await db.query(
            `SELECT * FROM announcements 
             WHERE target_scope = 'all' 
             OR target_scope IN (SELECT name FROM teams t JOIN user_teams ut ON t.id = ut.team_id WHERE ut.user_id = $1)
             ORDER BY created_at DESC`,
            [userId]
        );

        res.status(200).json({ 
            success: true, 
            schedule: schedule.rows, 
            announcements: announcements.rows 
        });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
}




// GET /recommendation: 
// Write a function that takes the student’s schedules (where is_major is true) and returns a "Recommended Study/Work Window" based on their gaps.
// Should accept query params like ?focus=academics or ?focus=org_work.
// If academics: Prioritizes finding GE slots near Major subjects to minimize commute/wait time.
// If org_work: Prioritizes clearing large blocks of time for "Team-tasks."
export const recommendation = async (req, res) => {
    const userId = req.user; // TODO: Get user ID from JWT token
    const { focus } = req.query;

    try {
        // Find student's majors
        const majors = await db.query(
            'SELECT * FROM schedules WHERE user_id = $1 AND is_major = true',
            [userId]
        );

        // TODO: Improve advisor recommendation
        // Simple gap detection
        let recommend = "";
        if (focus === "academics") {
            recommend = "Academics";
        }
        else if (focus === "org_work") {
            recommend = "Org Work";
        }
        else {
            return res.status(400).json({ error: 'Invalid focus' });
        }
        // TODO: Add more complex gap detection
        res.status(200).json({ success: true, recommend, majors: majors.rows });

    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
}

// POST /schedule: 
// Batch insert subjects. 
// Critical: Add a is_major BOOLEAN column to your schedules table to distinguish fixed classes from flexible GEs.
export const postSchedule = async (req, res) => {
    const userId = req.user;
    const { tasks } = req.body;

    if (!tasks || tasks.length === 0) {
        return res.status(400).json({ error: 'Tasks are required' });
    }


    try {
        // using map and join formatted string
        // REVISION: Safe parameterized batch insertion to prevent SQL Injection
        const values = [];
        const placeholders = tasks.map((task, i) => {
            const offset = i * 7;
            values.push(userId, task.task_type, task.day_of_week, task.start_time, task.end_time, task.is_major, task.task_name);
            return `($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6}, $${offset + 7})`;
        }).join(','); 

        const query = `INSERT INTO schedules (user_id, task_type, day_of_week, start_time, end_time, is_major, task_name) 
                        VALUES ${placeholders} RETURNING *`;

        const result = await db.query(query, values);
        res.status(201).json({ success: true, data: result.rows });
    }
    catch (error) {
        res.status(500).json({ error: error.message });
    }
}


