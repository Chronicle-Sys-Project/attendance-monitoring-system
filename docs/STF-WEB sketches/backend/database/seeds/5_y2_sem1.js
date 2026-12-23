import { faker } from '@faker-js/faker';
import { db } from '../../configs/db.js';

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const runSeed = async () => {
    console.log('🌍 Starting Year 2, Semester 1 Seeding (The Rollover)...');

    try {
        await db.query('BEGIN');

        // 1. ENSURE NEW STATUSES EXIST (Defensive programming just in case)
        await db.query(`INSERT INTO acad_status (acad_status_name) VALUES ('Alumni'), ('Suspended') ON CONFLICT DO NOTHING`);

        // 2. FETCH LOOKUPS
        const statusRes = await db.query('SELECT acad_status_id, acad_status_name FROM acad_status');
        const statuses = statusRes.rows.reduce((acc, row) => {
            acc[row.acad_status_name] = row.acad_status_id;
            return acc;
        }, {});

        const rolesRes = await db.query('SELECT role_id FROM roles WHERE role_name = $1', ['Student']);
        const studentRoleId = rolesRes.rows[0].role_id;

        const coursesRes = await db.query('SELECT course_id FROM courses');
        const courses = coursesRes.rows.map(r => r.course_id);

        const venuesRes = await db.query('SELECT venue_id FROM venues');
        const venues = venuesRes.rows.map(r => r.venue_id);

        console.log('🧹 Clearing out all Y1 schedules and event tasks...');
        await db.query('DELETE FROM student_schedules'); 

        // 3. THE GRADUATION (Archiving Seniors)
        console.log('🎓 Processing Graduating Seniors...');
        const graduatesRes = await db.query(`
            UPDATE student_profiles 
            SET acad_status_id = $1 
            WHERE acad_status_id = $2 OR current_year_level >= 4
            RETURNING user_id, student_id
        `, [statuses['Alumni'], statuses['Graduating']]);
        
        const graduateUserIds = graduatesRes.rows.map(r => r.user_id);
        const graduateStudentIds = graduatesRes.rows.map(r => r.student_id);

        if (graduateUserIds.length > 0) {
            // Revoke system access
            await db.query(`DELETE FROM user_roles WHERE user_id = ANY($1)`, [graduateUserIds]);
            // Remove them from active teams
            await db.query(`DELETE FROM team_members WHERE student_id = ANY($1)`, [graduateStudentIds]);
        }

        // 4. THE SUSPENSIONS (Randomly suspending 2% of remaining students)
        console.log('⚖️ Processing Disciplinary Suspensions...');
        const toSuspendRes = await db.query(`
            SELECT user_id, student_id FROM student_profiles 
            WHERE acad_status_id != $1 
            ORDER BY RANDOM() LIMIT 15
        `, [statuses['Alumni']]);

        const suspendedUserIds = toSuspendRes.rows.map(r => r.user_id);
        const suspendedStudentIds = toSuspendRes.rows.map(r => r.student_id);

        if (suspendedUserIds.length > 0) {
            await db.query(`UPDATE student_profiles SET acad_status_id = $1 WHERE student_id = ANY($2)`, [statuses['Suspended'], suspendedStudentIds]);
            await db.query(`DELETE FROM user_roles WHERE user_id = ANY($1)`, [suspendedUserIds]); // Revoke access
            await db.query(`DELETE FROM team_members WHERE student_id = ANY($1)`, [suspendedStudentIds]); // Kick off teams
        }

        // 5. THE PROMOTION (Aging everyone else up)
        console.log('📈 Aging up all remaining active students...');
        await db.query(`
            UPDATE student_profiles 
            SET current_year_level = current_year_level + 1 
            WHERE acad_status_id NOT IN ($1, $2)
        `, [statuses['Alumni'], statuses['Suspended']]);

        // Fix logic for those who were "Freshmen" status -> now "Regular"
        await db.query(`
            UPDATE student_profiles 
            SET acad_status_id = $1 
            WHERE acad_status_id = $2
        `, [statuses['Regular'], statuses['Freshman']]);

        // 6. SPAWNING THE NEW GENERATION (New Blank Slates)
        const newFreshmenCount = 200;
        console.log(`👶 Spawning ${newFreshmenCount} brand new Year 1 Freshmen...`);
        const defaultPasswordHash = '$2b$10$EpD3lq0pW6I0m9J9.qXo.eU3c4b/Y1aR.1/K6E2e6E2e6E2e6E2e'; 

        for (let i = 0; i < newFreshmenCount; i++) {
            const firstName = faker.person.firstName();
            const lastName = faker.person.lastName();
            const email = faker.internet.email({ firstName, lastName, provider: 'university.edu.ph' });
            
            const userRes = await db.query(
                `INSERT INTO users (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING user_id`,
                [`${firstName} ${lastName}`, email, defaultPasswordHash]
            );
            const userId = userRes.rows[0].user_id;

            // Grant access to new students
            await db.query(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)`, [userId, studentRoleId]);
            
            const profileRes = await db.query(
                `INSERT INTO student_profiles (user_id, course_id, current_year_level, acad_status_id, panata_group_id) 
                 VALUES ($1, $2, $3, $4, $5) RETURNING student_id`,
                [userId, getRandom(courses), 1, statuses['Freshman'], null]
            );

            // Base schedule for the new kids
            await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
            [profileRes.rows[0].student_id, getRandom(venues), 'Y2 Base GE Class', 1, '08:00:00', '09:30:00', false]);
        }

        // 7. GENERATE BASE SCHEDULES FOR RETURNING ACTIVE STUDENTS
        console.log('📅 Generating Y2 Sem 1 schedules for active returning students...');
        const activeReturningRes = await db.query(`
            SELECT student_id FROM student_profiles 
            WHERE acad_status_id NOT IN ($1, $2) AND current_year_level > 1
        `, [statuses['Alumni'], statuses['Suspended']]);

        for (const student of activeReturningRes.rows) {
            await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
            [student.student_id, getRandom(venues), 'Y2 Advanced Major', 2, '10:00:00', '13:00:00', false]);
        }

        await db.query('COMMIT'); 
        console.log(`\n✅ Timeline 5 successfully seeded!`);
        console.log(`🎓 Graduated: ${graduateUserIds.length} users (Access Revoked)`);
        console.log(`⚖️ Suspended: ${suspendedUserIds.length} users (Access Revoked)`);
        console.log(`👶 New Freshmen: ${newFreshmenCount} users generated.`);

    } catch (error) {
        await db.query('ROLLBACK');
        console.error('\n❌ Error during Timeline 5 seed:', error);
    } finally {
        await db.end();
        process.exit();
    }
};

runSeed();