import { faker } from '@faker-js/faker';
import { db } from '../../configs/db.js';

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const getMultipleRandom = (arr, num) => {
    const shuffled = [...arr].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, num);
};

const runSeed = async () => {
    console.log('🔥 Starting Year 1, Big Event Seeding (The Collision Test)...');

    try {
        await db.query('BEGIN');

        // 1. FETCH LOOKUPS & ACTIVE STUDENTS
        const venuesRes = await db.query('SELECT venue_id FROM venues');
        const venues = venuesRes.rows.map(r => r.venue_id);

        const statusRes = await db.query('SELECT acad_status_id, acad_status_name FROM acad_status');
        const statuses = statusRes.rows.reduce((acc, row) => {
            acc[row.acad_status_name] = row.acad_status_id;
            return acc;
        }, {});

        // Fetch everyone who isn't graduating (Seniors are usually exempt from grunt event work)
        const activeStudentsRes = await db.query(`
            SELECT student_id, current_year_level 
            FROM student_profiles 
            WHERE acad_status_id != $1
        `, [statuses['Graduating']]);
        
        const activeStudents = activeStudentsRes.rows;
        
        // Temporary Event Committees (Stored in memory, not in schema)
        const committees = ['Food Committee', 'Games Committee', 'Talent Production', 'Transport/Logistics', 'Hosts/Tech'];

        console.log('🧹 Clearing old schedules to prep for Midterm/Event Week...');
        await db.query('DELETE FROM student_schedules'); // Resetting the board for this specific week's simulation

        console.log(`💣 Injecting maximum chaos for ${activeStudents.length} students...`);
        let scheduleCount = 0;

        for (const student of activeStudents) {
            
            // 1. THE UNMOVABLE OBJECTS: Midterm Exams (Not interruptible)
            // Everyone gets 2 Midterm exams this week.
            await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
            [student.student_id, getRandom(venues), 'Midterm Exam - Major', 2, '09:00:00', '11:00:00', false]); // Tuesday
            
            await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
            [student.student_id, getRandom(venues), 'Midterm Exam - GE', 4, '13:00:00', '15:00:00', false]); // Thursday

            // 2. THE REGULAR DUTIES: Weekly Panata (Interruptible, but usually required)
            await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
            [student.student_id, getRandom(venues), 'Weekly Panata Meeting', 3, '16:00:00', '18:00:00', true]); // Wednesday

            // 3. THE CHAOS INJECTORS: Temporary Event Committees (Interruptible)
            // Assign 60% of students to a random event committee with heavy dry-run schedules
            if (Math.random() > 0.4) {
                const assignedCommittee = getRandom(committees);
                
                // Event Dry Run - Deliberately placed on Tuesday morning to COLLIDE with the Midterm Exam!
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), `${assignedCommittee} - Final Dry Run`, 2, '08:30:00', '12:00:00', true]); 

                // Event Setup - Late night Friday
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), `${assignedCommittee} - Venue Setup`, 5, '18:00:00', '22:00:00', true]); 
            }

            // 4. OVERACHIEVER TARGETING
            // If they are a 3rd year, give them team leadership tasks too
            if (student.current_year_level === 3) {
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Emergency Team Leads Meeting', 4, '14:00:00', '15:30:00', false]); // Collides with Thursday Midterm!
            }

            scheduleCount += 4; 
        }

        await db.query('COMMIT'); 
        console.log(`\n✅ Timeline 4 successfully seeded! Generated ${scheduleCount} overlapping schedules.`);
        console.log(`🧨 WARNING: Massive data collisions have been deliberately created on Tuesdays and Thursdays.`);

    } catch (error) {
        await db.query('ROLLBACK');
        console.error('\n❌ Error during Timeline 4 seed:', error);
    } finally {
        await db.end();
        process.exit();
    }
};

runSeed();