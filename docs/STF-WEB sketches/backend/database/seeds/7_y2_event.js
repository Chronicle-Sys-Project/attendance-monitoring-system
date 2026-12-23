import { db } from '../../configs/db.js';

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const runSeed = async () => {
    console.log('🎉 Starting Year 2, Big Event Seeding (The Ultimate Ghost Test)...');

    try {
        await db.query('BEGIN');

        // 1. FETCH LOOKUPS
        const venuesRes = await db.query('SELECT venue_id FROM venues');
        const venues = venuesRes.rows.map(r => r.venue_id);

        const statusRes = await db.query('SELECT acad_status_id, acad_status_name FROM acad_status');
        const statuses = statusRes.rows.reduce((acc, row) => {
            acc[row.acad_status_name] = row.acad_status_id;
            return acc;
        }, {});

        // 2. WIPE THE SLATE (Clear Summer Schedules)
        console.log('🧹 Clearing summer schedules to prep for University Week...');
        await db.query('DELETE FROM student_schedules');

        // 3. FETCH ABSOLUTELY EVERYONE (The Danger Query)
        // We are deliberately NOT filtering in the SQL query here to test our application-level logic.
        const allStudentsRes = await db.query(`SELECT student_id, current_year_level, acad_status_id FROM student_profiles`);
        const allStudents = allStudentsRes.rows;
        
        let scheduledCount = 0;
        let ghostIgnoredCount = 0;
        let conflictCount = 0;

        console.log(`💣 Attempting to schedule all ${allStudents.length} historical and active profiles...`);

        // 4. THE GHOST FILTER & SCHEDULING ENGINE
        for (const student of allStudents) {
            
            // THE GHOST TEST: Are they Alumni or Suspended?
            if (student.acad_status_id === statuses['Alumni'] || student.acad_status_id === statuses['Suspended']) {
                // Do absolutely nothing. They should not get schedules.
                ghostIgnoredCount++;
                continue; 
            }

            // FOR ACTIVE STUDENTS: Assign the massive mandatory campus event
            await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
            [student.student_id, getRandom(venues), 'U-Week Grand Opening Ceremony', 1, '08:00:00', '12:00:00', false]); // Monday Morning
            
            scheduledCount++;

            // INJECT CHAOS: 30% of active students also have a mandatory departmental meeting that clashes with the opening ceremony
            if (Math.random() < 0.3) {
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Mandatory Dept. Clearance Meeting', 1, '10:00:00', '11:30:00', false]); // Collides with Opening Ceremony!
                conflictCount++;
            }

            // SENIOR SPECIFIC EVENT
            if (student.current_year_level >= 4 && student.acad_status_id === statuses['Graduating']) {
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Graduation Rehearsal', 5, '13:00:00', '17:00:00', false]); // Friday Afternoon
                scheduledCount++;
            }
        }

        await db.query('COMMIT'); 
        console.log(`\n✅ Timeline 8 successfully seeded!`);
        console.log(`🛡️  Ghost Test Passed: ${ghostIgnoredCount} inactive users (Alumni/Suspended) were successfully bypassed and given no schedules.`);
        console.log(`📅 Schedules Assigned: ${scheduledCount} event blocks generated for active students.`);
        console.log(`💥 Conflicts Generated: ${conflictCount} students have overlapping non-interruptible schedules on Monday morning.`);

    } catch (error) {
        await db.query('ROLLBACK');
        console.error('\n❌ Error during Timeline 8 seed:', error);
    } finally {
        await db.end();
        process.exit();
    }
};

runSeed();