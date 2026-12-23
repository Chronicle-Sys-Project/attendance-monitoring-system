import { db } from '../../configs/db.js';

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const runSeed = async () => {
    console.log('☀️ Starting Year 2, Summer Seeding (The Remediation Wave)...');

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

        // 2. WIPE THE SLATE (End of Y2 Semester 2)
        console.log('🧹 Clearing heavy Y2 Semester 2 schedules...');
        await db.query('DELETE FROM student_schedules');

        // 3. FETCH ACTIVE STUDENTS
        const activeStudentsRes = await db.query(`
            SELECT student_id, current_year_level, acad_status_id 
            FROM student_profiles 
            WHERE acad_status_id NOT IN ($1, $2, $3)
        `, [statuses['Graduating'], statuses['Alumni'], statuses['Suspended']]);
        
        const activeStudents = activeStudentsRes.rows;
        
        let practicumCount = 0;
        let irregularCount = 0;
        let remediationDemotionCount = 0;

        // 4. GENERATE SUMMER SCHEDULES & PROCESS FAILURES
        console.log(`📝 Processing summer enrollments and academic penalties...`);
        
        for (const student of activeStudents) {
            let isNowIrregular = student.acad_status_id === statuses['Irregular'];

            // THE DEMOTION LOGIC: 15% of Regulars failed a class and become Irregular
            if (student.acad_status_id === statuses['Regular'] && Math.random() < 0.15) {
                await db.query(`UPDATE student_profiles SET acad_status_id = $1 WHERE student_id = $2`, 
                [statuses['Irregular'], student.student_id]);
                isNowIrregular = true;
                remediationDemotionCount++;
            }

            // ASSIGN SCHEDULES BASED ON NEW STATE
            if (student.current_year_level === 3) {
                // 3rd Years taking Practicum (OJT) - Very long hours
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Y2 Summer Practicum / OJT', 1, '08:00:00', '17:00:00', false]); // 9-hour block!
                practicumCount++;
            } 
            
            if (isNowIrregular) {
                // Irregulars (Original + Newly Demoted) taking Remediation
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Summer Remediation Subject', 3, '09:00:00', '12:00:00', false]); 
                irregularCount++;
            }
        }

        await db.query('COMMIT'); 
        console.log(`\n✅ Timeline 7 successfully seeded!`);
        console.log(`📉 Demotions: ${remediationDemotionCount} 'Regular' students failed a class, were demoted to 'Irregular', and forced into summer classes.`);
        console.log(`💼 Practicums: ${practicumCount} 3rd-year students assigned to 9-hour OJT blocks.`);
        console.log(`📚 Remediation: ${irregularCount} total Irregular students taking catch-up classes.`);

    } catch (error) {
        await db.query('ROLLBACK');
        console.error('\n❌ Error during Timeline 7 seed:', error);
    } finally {
        await db.end();
        process.exit();
    }
};

runSeed();