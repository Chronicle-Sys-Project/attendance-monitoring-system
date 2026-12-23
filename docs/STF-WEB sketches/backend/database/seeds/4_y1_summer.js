import { db } from '../../configs/db.js';

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const runSeed = async () => {
    console.log('☀️ Starting Year 1, Summer Semester Seeding (The Quiet Period)...');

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

        // 2. WIPE THE SLATE (End of Semester 2)
        console.log('🧹 Clearing heavy Semester 2 schedules...');
        await db.query('DELETE FROM student_schedules');

        // 3. FETCH ONLY SUMMER-ELIGIBLE STUDENTS
        // You mentioned 3rd years usually have summer classes, plus irregulars catching up.
        console.log('🔍 Filtering students eligible for Summer load...');
        const summerStudentsRes = await db.query(`
            SELECT student_id, current_year_level, acad_status_id 
            FROM student_profiles 
            WHERE current_year_level = 3 
               OR acad_status_id = $1
        `, [statuses['Irregular']]);
        
        const summerStudents = summerStudentsRes.rows;
        let scheduleCount = 0;

        // 4. GENERATE LIGHT SUMMER SCHEDULES
        console.log(`📝 Assigning light summer load to ${summerStudents.length} students...`);
        for (const student of summerStudents) {
            
            if (student.current_year_level === 3) {
                // 3rd Years taking a standard major/practicum subject (Usually long hours, fewer days)
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Summer Major / Practicum', 1, '08:00:00', '12:00:00', false]); // Monday morning block
            } 
            
            if (student.acad_status_id === statuses['Irregular']) {
                // Irregulars catching up on missed GE subjects
                await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
                [student.student_id, getRandom(venues), 'Summer Catch-up GE', 3, '13:00:00', '16:00:00', false]); // Wednesday afternoon block
            }

            scheduleCount++;
        }

        await db.query('COMMIT'); 
        console.log(`\n✅ Timeline 3 successfully seeded! The campus is quiet. Only ${scheduleCount} summer schedules were generated.`);

    } catch (error) {
        await db.query('ROLLBACK');
        console.error('\n❌ Error during Timeline 3 seed:', error);
    } finally {
        await db.end();
        process.exit();
    }
};

runSeed();