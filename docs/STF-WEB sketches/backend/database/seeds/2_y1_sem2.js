import { faker } from '@faker-js/faker';
import { db } from '../../configs/db.js';

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const runSeed = async () => {
    console.log('🔄 Starting Year 1, Semester 2 Seeding (The Shift)...');

    try {
        await db.query('BEGIN'); // Start transaction

        // 1. FETCH LOOKUPS & EXISTING STATE
        const venuesRes = await db.query('SELECT venue_id FROM venues');
        const venues = venuesRes.rows.map(r => r.venue_id);

        const coursesRes = await db.query('SELECT course_id FROM courses');
        const courses = coursesRes.rows.map(r => r.course_id);

        const statusRes = await db.query('SELECT acad_status_id, acad_status_name FROM acad_status');
        const statuses = statusRes.rows.reduce((acc, row) => {
            acc[row.acad_status_name] = row.acad_status_id;
            return acc;
        }, {});

        const rolesRes = await db.query('SELECT role_id FROM roles WHERE role_name = $1', ['Student']);
        const studentRoleId = rolesRes.rows[0].role_id;

        const defaultPasswordHash = '$2b$10$EpD3lq0pW6I0m9J9.qXo.eU3c4b/Y1aR.1/K6E2e6E2e6E2e6E2e';

        // 2. WIPE THE SLATE (End of Semester 1)
        console.log('🧹 Clearing obsolete Semester 1 schedules...');
        await db.query('DELETE FROM student_schedules'); // In a real app with history, you might archive, but for a live timetable view, wiping is standard.

        // 3. FETCH EXISTING ACTIVE STUDENTS
        console.log('📖 Fetching active students for Semester 2 enrollment...');
        const activeStudentsRes = await db.query(`
            SELECT sp.student_id, sp.acad_status_id 
            FROM student_profiles sp
            WHERE sp.acad_status_id != $1
        `, [statuses['Graduating']]); // We don't schedule the graduating ghost seniors heavily
        
        const activeStudents = activeStudentsRes.rows;
        let scheduleCount = 0;

        // 4. GENERATE SEMESTER 2 SCHEDULES
        for (const student of activeStudents) {
            const isIrregular = student.acad_status_id === statuses['Irregular'];

            if (isIrregular) {
                // Break the Over-Conflicted / Irregular students on a Friday (Day 5)
                const conflictVenue = getRandom(venues);
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, conflictVenue, 'GE Class - Sem 2 Conflict', 5, '10:00:00', '11:30:00', false]);
                
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, conflictVenue, 'Make-up Panata Meeting', 5, '10:00:00', '12:00:00', false]);
            } else {
                // Standard students get new Tuesday/Thursday (Days 2 & 4) schedules for Sem 2
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Standard GE Class - Sem 2', 2, '08:00:00', '09:30:00', false]);
                
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Major Subject - Sem 2', 4, '13:00:00', '16:00:00', false]);
            }
            scheduleCount++;
        }

        // 5. INJECT MID-YEAR TRANSFEREES
        console.log('🎒 Enrolling mid-year Transferees...');
        const transfereeCount = 20;
        
        for (let i = 0; i < transfereeCount; i++) {
            const firstName = faker.person.firstName();
            const lastName = faker.person.lastName();
            const email = faker.internet.email({ firstName, lastName, provider: 'university.edu.ph' });
            
            const userRes = await db.query(
                `INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING user_id`,
                [`${firstName} ${lastName}`, email, defaultPasswordHash]
            );
            const userId = userRes.rows[0].user_id;

            await db.query(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)`, [userId, studentRoleId]);
            
            const profileRes = await db.query(
                `INSERT INTO student_profiles (user_id, course_id, current_year_level, acad_status_id, panata_group_id) 
                 VALUES ($1, $2, $3, $4, $5) RETURNING student_id`,
                [userId, getRandom(courses), 2, statuses['Transferee'], null] // Transferees come in at Year 2 usually, no panata yet
            );
            
            // Give them a standard schedule
            await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
            [profileRes.rows[0].student_id, getRandom(venues), 'Catch-up GE Class', 1, '10:00:00', '12:00:00', false]);
        }

        await db.query('COMMIT'); // Save everything
        console.log(`\n✅ Timeline 2 successfully seeded! Migrated ${activeStudents.length} students and added ${transfereeCount} transferees.`);

    } catch (error) {
        await db.query('ROLLBACK'); // Abort if something fails
        console.error('\n❌ Error during Timeline 2 seed:', error);
    } finally {
        await db.end();
        process.exit();
    }
};

runSeed();