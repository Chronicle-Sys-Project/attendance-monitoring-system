import { faker } from '@faker-js/faker';
import { db } from '../../configs/db.js';

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const runSeed = async () => {
    console.log('🔄 Starting Year 2, Semester 2 Seeding (The Return)...');

    try {
        await db.query('BEGIN');

        // 1. FETCH LOOKUPS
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

        // 2. WIPE THE SLATE (End of Y2 Semester 1)
        console.log('🧹 Clearing Y2 Semester 1 schedules...');
        await db.query('DELETE FROM student_schedules'); 

        // 3. PROCESS THE SUSPENDED STUDENTS (The Appeals)
        console.log('⚖️ Processing Appeals for Suspended Students...');
        const suspendedRes = await db.query(`
            SELECT user_id, student_id FROM student_profiles 
            WHERE acad_status_id = $1
        `, [statuses['Suspended']]);
        
        const suspendedStudents = suspendedRes.rows;
        let reinstatedCount = 0;
        let rejectedCount = 0;

        for (const student of suspendedStudents) {
            // 50% chance to be reinstated, 50% chance to be rejected
            if (Math.random() > 0.5) {
                // REINSTATED: Restore to 'Irregular' (since they missed a semester) and grant access
                await db.query(`UPDATE student_profiles SET acad_status_id = $1 WHERE student_id = $2`, [statuses['Irregular'], student.student_id]);
                await db.query(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)`, [student.user_id, studentRoleId]);
                reinstatedCount++;
            } else {
                // REJECTED: Remain Suspended. Access remains revoked.
                rejectedCount++;
            }
        }

        // 4. FETCH ACTIVE STUDENTS (Including newly reinstated ones)
        console.log('📖 Fetching active students for Semester 2 enrollment...');
        const activeStudentsRes = await db.query(`
            SELECT student_id, acad_status_id 
            FROM student_profiles 
            WHERE acad_status_id NOT IN ($1, $2)
        `, [statuses['Graduating'], statuses['Alumni'], statuses['Suspended']]); 
        
        const activeStudents = activeStudentsRes.rows;
        let scheduleCount = 0;

        // 5. GENERATE SEMESTER 2 SCHEDULES
        for (const student of activeStudents) {
            const isIrregular = student.acad_status_id === statuses['Irregular'];

            if (isIrregular) {
                // Irregulars (and newly reinstated students) get messy catch-up schedules
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Catch-up / Reinstatement Subject', 5, '09:00:00', '12:00:00', false]);
            } else {
                // Standard active students
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Standard GE Class - Y2 Sem 2', 2, '10:00:00', '11:30:00', false]);
                
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Major Subject - Y2 Sem 2', 4, '14:00:00', '17:00:00', false]);
            }
            scheduleCount++;
        }

        // 6. INJECT NEW MID-YEAR TRANSFEREES
        const transfereeCount = 15;
        console.log(`🎒 Enrolling ${transfereeCount} mid-year Transferees...`);
        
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
                [userId, getRandom(courses), 2, statuses['Transferee'], null]
            );
            
            await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
            [profileRes.rows[0].student_id, getRandom(venues), 'Transferee Eval Class', 1, '13:00:00', '16:00:00', false]);
        }

        await db.query('COMMIT'); 
        console.log(`\n✅ Timeline 6 successfully seeded!`);
        console.log(`⚖️ Appeals Board: ${reinstatedCount} students Reinstated (Access Granted), ${rejectedCount} students Rejected (Access Denied).`);
        console.log(`🎒 Transferees: ${transfereeCount} newly enrolled.`);
        console.log(`📅 Schedules: ${scheduleCount} active schedules generated.`);

    } catch (error) {
        await db.query('ROLLBACK'); 
        console.error('\n❌ Error during Timeline 6 seed:', error);
    } finally {
        await db.end();
        process.exit();
    }
};

runSeed();