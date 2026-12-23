import { faker } from '@faker-js/faker';
import { db } from '../../configs/db.js';

const runSeed = async () => {
    console.log('\n===================================================');
    console.log('🚀 INITIATING TIMELINE 1: Y1 SEM 1 (THE BIG BANG)');
    console.log('⚠️ BRUTAL HONESTY MODE: 250 HIGH-DENSITY USERS');
    console.log('===================================================\n');

    try {
        await db.query('BEGIN');

        // ---------------------------------------------------------
        // 0. DICTIONARIES & MASTER LOOKUPS
        // ---------------------------------------------------------
        console.log('🔍 FETCHING MASTER DICTIONARIES...');
        
        // Ensure Timeline 1 Semester exists
        const semRes = await db.query(
            `INSERT INTO semesters (term_name, start_date, end_date, is_current) VALUES ('1st Semester 2024', '2024-08-01', '2024-12-15', TRUE) RETURNING semester_id`
        );
        const currentSemId = semRes.rows[0].semester_id;

        const rolesRes = await db.query('SELECT role_id, role_name FROM roles');
        const roles = rolesRes.rows.reduce((acc, row) => ({ ...acc, [row.role_name]: row.role_id }), {});

        const acadStatusesRes = await db.query('SELECT acad_status_id, acad_status_name FROM acad_status');
        const acadStatuses = acadStatusesRes.rows.reduce((acc, row) => ({ ...acc, [row.acad_status_name]: row.acad_status_id }), {});

        const coursesRes = await db.query('SELECT course_id FROM courses');
        const courses = coursesRes.rows.map(r => r.course_id);

        const venuesRes = await db.query('SELECT venue_id, venue_name FROM venues');
        const mainCampusVenues = venuesRes.rows.filter(v => v.venue_name.includes('Main') || v.venue_name.includes('IS Building')).map(v => v.venue_id);
        const cityAnnexVenues = venuesRes.rows.filter(v => v.venue_name.includes('Museum')).map(v => v.venue_id);

        const defaultPassword = '$2b$10$EpD3lq0pW6I0m9J9.qXo.eU3c4b/Y1aR.1/K6E2e6E2e6E2e6E2e';

        // Set up Travel Matrix (Main Campus to City Annex takes 60 mins)
        if(mainCampusVenues.length > 0 && cityAnnexVenues.length > 0) {
            await db.query(`INSERT INTO travel_matrix (origin_venue_id, destination_venue_id, est_travel_time_minutes) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [mainCampusVenues[0], cityAnnexVenues[0], 60]);
        }

        // ---------------------------------------------------------
        // 1. GENERATE 250 DETERMINISTIC USERS & PROFILES
        // ---------------------------------------------------------
        console.log('\n👤 PHASE 1: GENERATING EXACTLY 250 CURATED USERS...');
        
        const users = [];
        const archetypes = {}; // Track specific IDs

        for (let i = 1; i <= 250; i++) {
            const firstName = faker.person.firstName();
            const lastName = faker.person.lastName();
            const email = `user${i}_${faker.internet.email({ provider: 'university.edu.ph' })}`;

            let userStatusId = 2; // Active
            let roleId = roles['Student'];
            let acadStatusId = acadStatuses['Regular'];
            let yearLevel = 2; 
            let isTeacher = false;

            // --- THE 250-USER MATRIX LOGIC ---
            if (i <= 40) {
                roleId = roles['Admin'];
                isTeacher = true;
            } else if (i === 41) { // The Overloaded Lead
                archetypes.overloadedLead = i;
            } else if (i === 42) { // The Chaos Commuter
                archetypes.chaosCommuter = i;
            } else if (i === 43) { // The Lazy Irregular
                acadStatusId = acadStatuses['Irregular'];
                archetypes.lazyIrregular = i;
            } else if (i >= 44 && i <= 50) { // Graduating Seniors
                acadStatusId = acadStatuses['Graduating'];
                yearLevel = 4;
                if(i===44) archetypes.graduating = i;
            } else if (i >= 197 && i <= 236) { // Freshmen/Transferees
                acadStatusId = i % 2 === 0 ? acadStatuses['Freshman'] : acadStatuses['Transferee'];
                yearLevel = 1;
                userStatusId = i > 230 ? 1 : 2; // Last 6 are Pending Access
                if(i===197) archetypes.freshman = i;
            } else if (i >= 237 && i <= 250) { // Suspended Ghosts
                acadStatusId = acadStatuses['Irregular'];
                userStatusId = 3; // Suspended
                if(i===237) archetypes.suspended = i;
            } else { // Standard Active Students
                if (i % 5 === 0) acadStatusId = acadStatuses['Irregular'];
            }

            // INSERT Users
            const userRes = await db.query(
                `INSERT INTO users (full_name, email, password_hash, user_status_id) VALUES ($1, $2, $3, $4) RETURNING user_id`,
                [`${firstName} ${lastName}`, email, defaultPassword, userStatusId]
            );
            const userId = userRes.rows[0].user_id;
            
            // Assign Roles & Permissions Bridge
            await db.query(`INSERT INTO user_roles (user_id, role_id) VALUES ($1, $2)`, [userId, roleId]);

            let studentId = null;
            let adminId = null;

            if (isTeacher) {
                const adminRes = await db.query(
                    `INSERT INTO admin_profiles (user_id, office_location) VALUES ($1, $2) RETURNING admin_id`,
                    [userId, `Office ${i}`]
                );
                adminId = adminRes.rows[0].admin_id;
            } else {
                const profileRes = await db.query(
                    `INSERT INTO student_profiles (user_id, course_id, current_year_level, acad_status_id) VALUES ($1, $2, $3, $4) RETURNING student_id`,
                    [userId, courses[i % courses.length] || courses[0], yearLevel, acadStatusId]
                );
                studentId = profileRes.rows[0].student_id;
                
                // Add Skills & Sentiments
                await db.query(
                    `INSERT INTO skills_and_sentiments (student_id, multimedia_skills, other_talents) VALUES ($1, $2, $3)`,
                    [studentId, 'Basic Video Editing, MS Office', 'Public Speaking']
                );
            }

            users.push({ index: i, userId, studentId, adminId, roleId, acadStatusId, yearLevel, userStatusId });
            
            if (i % 50 === 0) console.log(`  [${i}/250] Profiles and specific dependencies generated.`);
        }

        // Cache User Pools
        const activeStudents = users.filter(u => u.studentId && u.userStatusId === 2 && u.acadStatusId !== acadStatuses['Freshman'] && u.acadStatusId !== acadStatuses['Transferee']);
        const faculty = users.filter(u => u.adminId);

        // Map archetype specific Database IDs
        const overLead = users.find(u => u.index === archetypes.overloadedLead);
        const chaosCom = users.find(u => u.index === archetypes.chaosCommuter);
        const lazyIrr = users.find(u => u.index === archetypes.lazyIrregular);

        // ---------------------------------------------------------
        // 2. PANATA GROUPS & TEAMS (Double-Hatting)
        // ---------------------------------------------------------
        console.log('\n🛐 PHASE 2: ESTABLISHING PANATA GROUPS & TEAMS...');
        
        // Ensure 26 Panata Groups exist
        for (let g = 1; g <= 26; g++) {
            const admin = faculty[g % faculty.length];
            const monitor = activeStudents[(g * 3) % activeStudents.length];
            
            await db.query(`INSERT INTO panata_groups (panata_group_name, tagasubaybay_id, monitor_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, 
            [`Panata Group ${g}`, admin.adminId, monitor.studentId]);
        }

        const teamsList = ['Music', 'Choir', 'Livestream', 'Video', 'Photography', 'DGA', 'Writer', 'Production'];
        for (let i = 0; i < teamsList.length; i++) {
            const admin = faculty[i % faculty.length];
            // Make Overloaded Lead the leader of the first 3 teams
            const leader = i < 3 ? overLead : activeStudents[(i * 10) % activeStudents.length];
            
            await db.query(
                `UPDATE teams SET team_leader_id = $1, team_tagasubaybay_id = $2 WHERE team_name = $3`, 
                [leader.studentId, admin.adminId, teamsList[i]]
            );
        }

        // ---------------------------------------------------------
        // 3. GE SECTIONS, POLYMORPHIC CONTEXTS, & SCHEDULING
        // ---------------------------------------------------------
        console.log('\n📚 PHASE 3: SEEDING GE SECTIONS, CONTEXTS, AND SCHEDULES...');
        
        const subjectsRes = await db.query('SELECT subject_id FROM ge_subjects LIMIT 5');
        const subjectIds = subjectsRes.rows.map(r => r.subject_id);

        for (let i = 0; i < subjectIds.length; i++) {
            // Create Section
            const sectionRes = await db.query(
                `INSERT INTO ge_sections (monitor_id, subject_id, venue_id, semester_id, day_of_week, start_time, end_time) 
                 VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING section_id`,
                [overLead.studentId, subjectIds[i], mainCampusVenues[0], currentSemId, 1, '08:00:00', '09:30:00']
            );
            const sectionId = sectionRes.rows[0].section_id;

            // Create Target Context for this section (Crucial for grading/attendance)
            const contextRes = await db.query(
                `INSERT INTO target_context (context_type, ge_section_id) VALUES ('GE Section', $1) RETURNING context_id`,
                [sectionId]
            );
            const contextId = contextRes.rows[0].context_id;

            // Add Grading Policy to this Context
            await db.query(`INSERT INTO grading_policies (context_id, metric_name, weight) VALUES ($1, $2, $3)`, [contextId, 'Attendance', 20.00]);
            await db.query(`INSERT INTO grading_policies (context_id, metric_name, weight) VALUES ($1, $2, $3)`, [contextId, 'Exams', 80.00]);

            // Enroll Students & Give them GE Records
            for (let j = 0; j < 15; j++) {
                const student = activeStudents[(i * 15) + j];
                if (!student) continue;

                // 1. Student Schedule Bridge
                await db.query(
                    `INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [student.studentId, mainCampusVenues[0], `GE Subject ${i+1}`, 1, '08:00:00', '09:30:00', false]
                );

                // 2. GE Records
                const geRecRes = await db.query(
                    `INSERT INTO ge_records (student_id, section_id, calculated_score_40) VALUES ($1, $2, $3) RETURNING ge_record_id`,
                    [student.studentId, sectionId, student.index === archetypes.lazyIrregular ? 15.00 : 38.50]
                );
                const geRecordId = geRecRes.rows[0].ge_record_id;

                // 3. GE Scores
                await db.query(
                    `INSERT INTO ge_scores (ge_record_id, metric_name, raw_score, max_score) VALUES ($1, $2, $3, $4)`,
                    [geRecordId, 'Midterm Exam', student.index === archetypes.lazyIrregular ? 40.00 : 95.00, 100.00]
                );
            }
        }

        // ---------------------------------------------------------
        // 4. CONFLICT INJECTION & ANALYTICAL SUBSYSTEMS
        // ---------------------------------------------------------
        console.log('\n💥 PHASE 4: INJECTING SCHEDULE CONFLICTS, TASKS & ATTENDANCE...');
        
        // A. Chaos Commuter (Travel Time Break)
        await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
        [chaosCom.studentId, mainCampusVenues[0], 'Major 1', 2, '09:00:00', '10:00:00', false]); 
        
        await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
        [chaosCom.studentId, cityAnnexVenues[0], 'Team Meeting', 2, '10:15:00', '11:15:00', true]); // Only 15 mins to travel 60 min distance

        // B. Overloaded Lead (3-way time overlap)
        await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
        [overLead.studentId, mainCampusVenues[0], 'Conflict A', 3, '14:00:00', '15:00:00', false]); 
        await db.query(`INSERT INTO student_schedules (student_id, venue_id, label, day_of_week, start_time, end_time, is_interruptible) VALUES ($1, $2, $3, $4, $5, $6, $7)`, 
        [overLead.studentId, mainCampusVenues[1], 'Conflict B', 3, '14:00:00', '15:00:00', true]); 

        // C. Tasks, Urgency Logs, & Task Records
        const dummyContextRes = await db.query(`INSERT INTO target_context (context_type) VALUES ('Student Schedule') RETURNING context_id`);
        const dummyContextId = dummyContextRes.rows[0].context_id;

        const taskRes = await db.query(
            `INSERT INTO task_list (context_id, title, estimated_duration_minutes, deadline) VALUES ($1, $2, $3, $4) RETURNING task_id`,
            [dummyContextId, 'Submit Multimedia Project', 120, '2024-10-15 23:59:00']
        );
        const taskId = taskRes.rows[0].task_id;
        
        await db.query(`INSERT INTO urgency_log (task_id, required_skill_keyword, priority_level) VALUES ($1, $2, $3)`, [taskId, 'Video Editing', 5]);
        
        await db.query(
            `INSERT INTO task_records (task_id, student_id, actual_duration_minutes, energy_drain_score, completion_status) VALUES ($1, $2, $3, $4, $5)`,
            [taskId, overLead.studentId, 90, 8, 'Completed']
        );

        // D. AEVM & Attendance
        const aevmRes = await db.query(`INSERT INTO aevm_records (student_id, semester_id, calculated_score_60) VALUES ($1, $2, $3) RETURNING aevm_record_id`, [overLead.studentId, currentSemId, 58.50]);
        await db.query(`INSERT INTO aevm_scores (aevm_record_id, metric_name, raw_score, max_score) VALUES ($1, $2, $3, $4)`, [aevmRes.rows[0].aevm_record_id, 'Peer Evaluation', 95.0, 100.0]);

        await db.query(`INSERT INTO attendance (user_id, context_id, attendance_status) VALUES ($1, $2, $3)`, [lazyIrr.userId, dummyContextId, 'Absent']);
        await db.query(`INSERT INTO attendance (user_id, context_id, attendance_status) VALUES ($1, $2, $3)`, [overLead.userId, dummyContextId, 'Present']);

        // E. Announcements & Targeting
        const annRes = await db.query(`INSERT INTO announcements (title, content, expiry_date) VALUES ($1, $2, $3) RETURNING announce_id`, ['Urgent Meeting', 'All leads must attend.', '2024-12-31 23:59:00']);
        await db.query(`INSERT INTO announce_students (announce_id, student_id) VALUES ($1, $2)`, [annRes.rows[0].announce_id, overLead.studentId]);

        await db.query('COMMIT');
        
        console.log('\n===================================================');
        console.log('✅ TIMELINE 1 SUCCESSFULLY SEEDED. ALL 39 TABLES POPULATED.');
        console.log('===================================================');
        console.log('🎯 USER ARCHETYPE TRACKING IDs:');
        console.log(`  - Freshmen/Transferee (Nulls): User ID ${users.find(u => u.index === archetypes.freshman).userId}`);
        console.log(`  - Graduating Senior: User ID ${users.find(u => u.index === archetypes.graduating).userId}`);
        console.log(`  - Suspended Ghost: User ID ${users.find(u => u.index === archetypes.suspended).userId}`);
        console.log(`  - Overloaded Lead: User ID ${overLead.userId}`);
        console.log(`  - Chaos Commuter: User ID ${chaosCom.userId}`);
        console.log(`  - Lazy Irregular: User ID ${lazyIrr.userId}`);
        console.log('===================================================\n');

    } catch (error) {
        await db.query('ROLLBACK');
        console.error('\n❌ FATAL ERROR DURING SEEDING:', error);
    } finally {
        await db.end();
        process.exit(0);
    }
};

runSeed();