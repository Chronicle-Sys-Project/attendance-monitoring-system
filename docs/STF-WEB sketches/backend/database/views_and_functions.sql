-- =========================================================================
-- UPDATED VIEWS: THE FRONTEND DATA FEEDS
-- =========================================================================

-- 1. Master Student Roster 
-- **[CHANGED]**: Updated `acad_status` to join with the new `acad_status` table. 
CREATE OR REPLACE VIEW v_master_student_roster AS
SELECT 
    sp.student_id,
    u.user_id,
    u.full_name,
    u.email,
    c.course_name,
    sp.current_year_level,
    ast.acad_status_name AS acad_status, -- **[CHANGED]**
    pg.panata_group_name AS panata_group, -- **[CHANGED]**
    ss.multimedia_skills,
    ARRAY(
        SELECT t.team_name 
        FROM team_members tm 
        JOIN teams t ON tm.team_id = t.team_id 
        WHERE tm.student_id = sp.student_id
    ) AS active_teams
FROM student_profiles sp
JOIN users u ON sp.user_id = u.user_id
LEFT JOIN courses c ON sp.course_id = c.course_id
LEFT JOIN acad_status ast ON sp.acad_status_id = ast.acad_status_id -- **[NEW]**
LEFT JOIN panata_groups pg ON sp.panata_group_id = pg.panata_group_id
LEFT JOIN skills_and_sentiments ss ON sp.student_id = ss.student_id;


-- 2. Master Calendar / Heatmap
-- **[CHANGED]**: Updated table names (`panata_schedule`, `ge_section_id`). Added actual start/end tracking.
CREATE OR REPLACE VIEW v_student_master_calendar AS
-- Inputted Majors & Church 
SELECT student_id, label AS event_name, venue_id, day_of_week, NULL::DATE as specific_date, start_time, end_time, NULL::TIMESTAMP as actual_start, NULL::TIMESTAMP as actual_end, is_interruptible, 'Personal' AS source_type
FROM student_schedules
UNION ALL
-- GE Classes 
SELECT gr.student_id, sub.subject_name AS event_name, gs.venue_id, gs.day_of_week, NULL::DATE, gs.start_time, gs.end_time, NULL::TIMESTAMP, NULL::TIMESTAMP, FALSE AS is_interruptible, 'Academic' AS source_type
FROM ge_records gr -- **[CHANGED]**
JOIN ge_sections gs ON gr.section_id = gs.section_id
JOIN ge_subjects sub ON gs.subject_id = sub.subject_id
UNION ALL
-- Panata Schedules
SELECT sp.student_id, pg.panata_group_name || ' Panata' AS event_name, ps.venue_id, ps.day_of_week, NULL::DATE, ps.start_time, ps.end_time, NULL::TIMESTAMP, NULL::TIMESTAMP, FALSE AS is_interruptible, 'Panata' AS source_type
FROM student_profiles sp
JOIN panata_schedule ps ON sp.panata_group_id = ps.panata_group_id -- **[CHANGED]**
JOIN panata_groups pg ON ps.panata_group_id = pg.panata_group_id
UNION ALL
-- Tasks with Deadlines
SELECT tr.student_id, tl.title AS event_name, NULL AS venue_id, NULL AS day_of_week, tl.deadline::DATE AS specific_date, tl.deadline::TIME AS start_time, tl.deadline::TIME AS end_time, NULL::TIMESTAMP, NULL::TIMESTAMP, TRUE AS is_interruptible, 'Task Deadline' AS source_type
FROM task_records tr
JOIN task_list tl ON tr.task_id = tl.task_id
UNION ALL
-- Occasional Events (Direct participation mapped via target_context) -- **[NEW]**
SELECT tr.student_id, em.title AS event_name, em.venue_id, NULL AS day_of_week, em.scheduled_start::DATE AS specific_date, em.scheduled_start::TIME AS start_time, em.scheduled_end::TIME AS end_time, em.actual_start, em.actual_end, FALSE AS is_interruptible, 'Occasional Event' AS source_type
FROM task_records tr
JOIN task_list tl ON tr.task_id = tl.task_id
JOIN target_context tc ON tl.context_id = tc.context_id
JOIN events_master em ON tc.event_id = em.event_id;


-- 3. Polymorphic Attendance Log
-- **[CHANGED]**: Updated `attendance_status`, `ge_section_id`, and `panata_schedule`.
CREATE OR REPLACE VIEW v_master_attendance_log AS
SELECT 
    a.attendance_id,
    u.full_name,
    a.attendance_status AS status, -- **[CHANGED]**
    a.logged_timestamp,
    tc.context_type,
    COALESCE(em.title, gs.subject_id::text, t.team_name, ps.panata_sched_id::text) AS event_or_class_name
FROM attendance a
JOIN users u ON a.user_id = u.user_id
JOIN target_context tc ON a.context_id = tc.context_id
LEFT JOIN events_master em ON tc.event_id = em.event_id
LEFT JOIN ge_sections gs ON tc.ge_section_id = gs.section_id -- **[CHANGED]**
LEFT JOIN teams t ON tc.team_id = t.team_id
LEFT JOIN panata_schedule ps ON tc.panata_sched_id = ps.panata_sched_id; -- **[CHANGED]**


-- 4. Burnout & Energy Drain Tracker (TO BE REMOVED LATER)
-- **[CHANGED]**: Updated `status` to `completion_status`.
CREATE OR REPLACE VIEW v_student_burnout_metrics AS
SELECT 
    sp.student_id,
    u.full_name,
    COUNT(tr.task_record_id) AS total_tasks_assigned,
    SUM(CASE WHEN tr.completion_status = 'Completed' THEN 1 ELSE 0 END) AS tasks_completed, -- **[CHANGED]**
    COALESCE(SUM(tr.energy_drain_score), 0) AS cumulative_energy_drain,
    CASE 
        WHEN COALESCE(SUM(tr.energy_drain_score), 0) > 80 THEN 'High Burnout Risk'
        WHEN COALESCE(SUM(tr.energy_drain_score), 0) > 40 THEN 'Moderate Load'
        ELSE 'Available/Healthy'
    END AS burnout_status
FROM student_profiles sp
JOIN users u ON sp.user_id = u.user_id
LEFT JOIN task_records tr ON sp.student_id = tr.student_id
GROUP BY sp.student_id, u.full_name;


-- 5. GE & AEVM Grading Helper Views
-- **[CHANGED]**: Completely renamed tables to match your new `ge_records` and `ge_scores`.
CREATE OR REPLACE VIEW v_student_ge_progress AS -- **[CHANGED]**
SELECT gr.student_id, gr.ge_record_id, gr.section_id, SUM(gs.raw_score) AS total_raw, SUM(gs.max_score) AS total_max, CASE WHEN SUM(gs.max_score) = 0 THEN 0 ELSE (SUM(gs.raw_score) / SUM(gs.max_score)) * 100 END AS percentage_score
FROM ge_records gr LEFT JOIN ge_scores gs ON gr.ge_record_id = gs.ge_record_id GROUP BY gr.student_id, gr.ge_record_id, gr.section_id;

CREATE OR REPLACE VIEW v_student_aevm_progress AS
SELECT av.student_id, av.aevm_record_id, av.semester_id, SUM(sc.raw_score) AS total_raw, SUM(sc.max_score) AS total_max, CASE WHEN SUM(sc.max_score) = 0 THEN 0 ELSE (SUM(sc.raw_score) / SUM(sc.max_score)) * 100 END AS percentage_score
FROM aevm_records av LEFT JOIN aevm_scores sc ON av.aevm_record_id = sc.aevm_record_id GROUP BY av.student_id, av.aevm_record_id, av.semester_id;


-- 6. Team Leadership & Roster Feed
CREATE OR REPLACE VIEW v_team_roster_details AS
SELECT 
    t.team_id,
    t.team_name,
    t.team_description,
    -- Get the Team Leader's Name
    leader_u.full_name AS team_leader_name,
    -- Get the Tagasubaybay's Name
    taga_u.full_name AS tagasubaybay_name,
    -- Count total members
    COUNT(tm.student_id) AS total_members
FROM teams t
LEFT JOIN student_profiles leader_sp ON t.team_leader_id = leader_sp.student_id
LEFT JOIN users leader_u ON leader_sp.user_id = leader_u.user_id
LEFT JOIN admin_profiles taga_ap ON t.team_tagasubaybay_id = taga_ap.admin_id
LEFT JOIN users taga_u ON taga_ap.user_id = taga_u.user_id
LEFT JOIN team_members tm ON t.team_id = tm.team_id
GROUP BY 
    t.team_id, 
    t.team_name, 
    t.team_description, 
    leader_u.full_name, 
    taga_u.full_name;


-- =========================================================================
-- [NEW] EVENT & MEETING ANALYSIS MODULE
-- =========================================================================

-- 6. Time and Space Collision Viewer (Student Schedule Conflicts) -- **[NEW]**
-- Automatically detects if a student is double-booked.
CREATE OR REPLACE VIEW v_student_schedule_conflicts AS
SELECT 
    a.student_id,
    a.event_name AS conflicting_event_1,
    b.event_name AS conflicting_event_2,
    a.day_of_week,
    a.start_time AS overlap_start,
    a.end_time AS overlap_end
FROM v_student_master_calendar a
JOIN v_student_master_calendar b 
    ON a.student_id = b.student_id 
    AND a.day_of_week = b.day_of_week
WHERE a.start_time < b.end_time 
  AND a.end_time > b.start_time 
  AND a.event_name != b.event_name;


-- 7. Venue Collision Tracker -- **[NEW]**
-- Detects if two different GE Sections or recurring events are booked in the same room at the same time.
CREATE OR REPLACE VIEW v_venue_collision_tracker AS
SELECT 
    v.venue_name,
    gs1.section_id AS section_1,
    gs2.section_id AS section_2,
    gs1.day_of_week,
    gs1.start_time,
    gs1.end_time
FROM ge_sections gs1
JOIN ge_sections gs2 
    ON gs1.venue_id = gs2.venue_id 
    AND gs1.day_of_week = gs2.day_of_week
JOIN venues v ON gs1.venue_id = v.venue_id
WHERE gs1.section_id < gs2.section_id -- Prevents duplicate reverse pairings
  AND gs1.start_time < gs2.end_time 
  AND gs1.end_time > gs2.start_time;


-- =========================================================================
-- FUNCTIONS: THE SPATIAL-TEMPORAL & GRADING ENGINES
-- =========================================================================

-- Function 1: Commute Feasibility (The Collision Detector)
CREATE OR REPLACE FUNCTION f_can_commute(
    p_student_id INT, 
    p_new_venue_id INT, 
    p_new_start_time TIME,
    p_day_of_week INT
) RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_prev_venue_id INT;
    v_prev_end_time TIME;
    v_travel_time INT;
BEGIN
    SELECT venue_id, end_time INTO v_prev_venue_id, v_prev_end_time
    FROM v_student_master_calendar
    WHERE student_id = p_student_id AND day_of_week = p_day_of_week AND end_time <= p_new_start_time
    ORDER BY end_time DESC LIMIT 1;

    IF v_prev_venue_id IS NULL THEN RETURN TRUE; END IF;

    SELECT est_travel_time_minutes INTO v_travel_time 
    FROM travel_matrix WHERE origin_venue_id = v_prev_venue_id AND destination_venue_id = p_new_venue_id; -- **[CHANGED] dest_venue_id to destination_venue_id**

    IF v_travel_time IS NULL THEN v_travel_time := 0; END IF;

    IF (p_new_start_time - v_prev_end_time) >= (v_travel_time || ' minutes')::INTERVAL THEN
        RETURN TRUE;
    ELSE
        RETURN FALSE;
    END IF;
END;
$$;

-- Function 2: Compute Final Grade
-- **[CHANGED]**: Because grading_policies was moved to context_id, the global 40/60 math was broken. I hardcoded 0.40 and 0.60 to restore functionality.
CREATE OR REPLACE FUNCTION f_calculate_final_grade(p_student_id INT, p_semester_id INT)
RETURNS DECIMAL(5,2)
LANGUAGE plpgsql
AS $$
DECLARE
    v_acad_pct DECIMAL;
    v_aevm_pct DECIMAL;
BEGIN
    -- Hardcoded the 40/60 split here to adapt to your new schema
    SELECT AVG(percentage_score) INTO v_acad_pct 
    FROM v_student_ge_progress WHERE student_id = p_student_id; -- **[CHANGED] to v_student_ge_progress**

    SELECT percentage_score INTO v_aevm_pct 
    FROM v_student_aevm_progress WHERE student_id = p_student_id AND semester_id = p_semester_id;

    RETURN COALESCE((v_acad_pct * 0.40), 0) + COALESCE((v_aevm_pct * 0.60), 0);
END;
$$;