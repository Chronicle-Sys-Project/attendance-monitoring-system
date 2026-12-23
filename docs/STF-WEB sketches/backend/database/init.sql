-- Note: Uncomment the next two lines ONLY if you need to nuke and reset the database
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public ;

-- -------------------------------------------------------------------------
-- 1. INDEPENDENT DICTIONARIES & MASTER TABLES
-- -------------------------------------------------------------------------

CREATE TABLE roles (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR (50) UNIQUE NOT NULL
);

CREATE TABLE permissions (
    permission_id SERIAL PRIMARY KEY,
    permission_name VARCHAR (50) UNIQUE NOT NULL
);

CREATE TABLE departments (
    dept_id SERIAL PRIMARY KEY,
    dept_name VARCHAR (100) UNIQUE NOT NULL
);

CREATE TABLE courses (
    course_id SERIAL PRIMARY KEY,
    dept_id INT REFERENCES departments(dept_id) ON DELETE CASCADE,
    course_name VARCHAR (100) NOT NULL
);

CREATE TABLE semesters (
    semester_id SERIAL PRIMARY KEY,
    term_name VARCHAR (50) NOT NULL, -- examples: "1st Semester", "2nd Semester", "Summer", etc
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_current BOOLEAN DEFAULT FALSE
);

-- ADDED: location for location clusters to determine where the venues are located (e.g., Main Campus, City Campus, etc) and for better organization of venues based on their location clusters.
CREATE TABLE locations (
    location_id SERIAL PRIMARY KEY,
    location_name VARCHAR (100) NOT NULL,
    location_cluster VARCHAR (255) NOT NULL -- e.g., "Main Campus", "City Campus","Outside Campus" etc
);

CREATE TABLE venues (
    venue_id SERIAL PRIMARY KEY,
    venue_name VARCHAR (100) NOT NULL,
    location_id INT REFERENCES locations(location_id) ON DELETE CASCADE,
    capacity INT DEFAULT 0
);

CREATE TABLE teams (
    team_id SERIAL PRIMARY KEY,
    team_name VARCHAR (100) NOT NULL,
    team_leader_id INT,
    team_tagasubaybay_id INT,
    team_description TEXT
);

-- ADDED tagasubaybay and monitor ids
CREATE TABLE panata_groups (
    panata_group_id SERIAL PRIMARY KEY,
    panata_group_name VARCHAR (100) NOT NULL,
    tagasubaybay_id INT,
    monitor_id INT
);

CREATE TABLE ge_subjects (
    subject_id SERIAL PRIMARY KEY,
    subject_name VARCHAR (150) NOT NULL
);


-- ADDED: acad_status to determine the academic status of the students (e.g., Regular, Irregular, Freshman, Graduating etc) and for better organization of students based on their academic status.
CREATE TABLE acad_status (
    acad_status_id SERIAL PRIMARY KEY,
    acad_status_name VARCHAR (50) NOT NULL
);

-- ADDED: user_status to  know if they are pending access, suspended, or active
CREATE TABLE user_status (
    user_status_id SERIAL PRIMARY KEY,
    status_name VARCHAR (50) NOT NULL
);



-- -------------------------------------------------------------------------
-- 2. FIRST-LEVEL DEPENDENCIES (Identity & Roles)
-- -------------------------------------------------------------------------
CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,
    full_name VARCHAR (100) NOT NULL,
    email VARCHAR (100) UNIQUE NOT NULL,
    password_hash VARCHAR (255), --optional if using external auth providers
    user_status_id INT REFERENCES user_status(user_status_id) DEFAULT 1, -- default to "Pending Access"
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    -- residence_zone VARCHAR(255) -- TEMPORARY for MVP testing
);

CREATE TABLE student_profiles (
    student_id SERIAL PRIMARY KEY,
    user_id INT UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    course_id INT REFERENCES courses(course_id),
    current_year_level INT NOT NULL, -- needs to be validated, automatically updated based on the current semester and the student's enrollment history, or manually updated by admin/tagasubaybay
    acad_status_id INT REFERENCES acad_status(acad_status_id),
    panata_group_id INT REFERENCES panata_groups(panata_group_id)
);

CREATE TABLE admin_profiles (
    admin_id SERIAL PRIMARY KEY,
    user_id INT UNIQUE REFERENCES users(user_id) ON DELETE CASCADE,
    office_location VARCHAR (100) NOT NULL -- soon to be replaced by location_id referencing the locations table for better organization of admin profiles based on their office locations
);

CREATE TABLE role_permissions (
    role_id INT REFERENCES roles(role_id) ON DELETE CASCADE,
    permission_id INT REFERENCES permissions(permission_id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
    user_id INT REFERENCES users(user_id) ON DELETE CASCADE,
    role_id INT REFERENCES roles(role_id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- CREATE TABLE travel_matrix (
--     origin_venue_id INT REFERENCES venues(venue_id) ON DELETE CASCADE,
--     destination_venue_id INT REFERENCES venues(venue_id) ON DELETE CASCADE,
--     est_travel_time_minutes INT NOT NULL,
--     PRIMARY KEY (origin_venue_id, destination_venue_id)
-- );


-- -------------------------------------------------------------------------
-- 3. SECOND-LEVEL DEPENDENCIES (Schedules, Sections, & Events)
-- -------------------------------------------------------------------------

-- CREATE TABLE skills_and_sentiments (
--     student_id INT PRIMARY KEY REFERENCES student_profiles(student_id) ON DELETE CASCADE,
--     multimedia_skills TEXT NOT NULL,
--     other_talents TEXT
-- );

CREATE TABLE team_members (
    team_id INT REFERENCES teams(team_id) ON DELETE CASCADE,
    student_id INT REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    specific_role VARCHAR (100), -- e.g., "Researcher", "Presenter", "Writer", etc. This allows for more detailed role assignments within teams beyond just the team leader.
    PRIMARY KEY (team_id, student_id)
);


-- ADDED monitor id
CREATE TABLE ge_sections (
    section_id SERIAL PRIMARY KEY,
    monitor_id INT,
    subject_id INT REFERENCES ge_subjects(subject_id),
    venue_id INT REFERENCES venues(venue_id),
    semester_id INT REFERENCES semesters(semester_id),
    day_of_week INT NOT NULL, -- 1 for Monday, 2 for Tuesday, etc
    start_time TIME NOT NULL,
    end_time TIME NOT NULL
);

CREATE TABLE student_schedules (
    sched_id SERIAL PRIMARY KEY,
    student_id INT REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    venue_id INT REFERENCES venues(venue_id),
    label VARCHAR (100) NOT NULL, -- e.g., "CS 101 - Monday Schedule", "CS 101 - Tuesday Schedule", etc 
    day_of_week INT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    -- is_interruptible BOOLEAN DEFAULT FALSE -- indicates if the schedule can be interrupted by events or not (e.g., regular class schedules are usually non-interruptible, while study group schedules can be interruptible)
);

-- CREATE TABLE schedule_exceptions (
--     exception_id SERIAL PRIMARY KEY,
--     student_id INT REFERENCES student_profiles(student_id) ON DELETE CASCADE,
--     exception_date DATE NOT NULL,
--     start_time TIME NOT NULL,
--     end_time TIME NOT NULL,
--     reason VARCHAR (255)
-- );

CREATE TABLE events_master(
    event_id SERIAL PRIMARY KEY,
    venue_id INT REFERENCES venues(venue_id),
    title VARCHAR (255) NOT NULL,
    scheduled_start TIMESTAMP NOT NULL,
    scheduled_end TIMESTAMP NOT NULL,
    actual_start TIMESTAMP, -- ADDED: actual start and end times to track the real-time occurrence of events and for better analysis of event durations and scheduling efficiency.
    actual_end TIMESTAMP
);

CREATE TABLE panata_schedule (
    panata_sched_id SERIAL PRIMARY KEY,
    panata_group_id INT REFERENCES panata_groups(panata_group_id) ON DELETE CASCADE,
    venue_id INT REFERENCES venues(venue_id),
    day_of_week INT NOT NULL, -- 1 for Monday, 2 for Tuesday, etc
    start_time TIME NOT NULL,
    end_time TIME NOT NULL
);


-- -------------------------------------------------------------------------
-- 4. POLYMORPHIC BRIDGE (The Target Context)
-- -------------------------------------------------------------------------
CREATE TABLE target_context (
    context_id SERIAL PRIMARY KEY,
    context_type VARCHAR (50) NOT NULL, -- e.g., "GE Section", "Student Schedule", "Panata Schedule", etc.
    event_id INT REFERENCES events_master(event_id) ON DELETE CASCADE, -- optional reference
    ge_section_id INT REFERENCES ge_sections(section_id) ON DELETE CASCADE, -- optional reference
    team_id INT REFERENCES teams(team_id) ON DELETE CASCADE, -- optional reference
    panata_sched_id INT REFERENCES panata_schedule(panata_sched_id) ON DELETE CASCADE -- optional reference
);

-- -------------------------------------------------------------------------
-- 5. TRANSACTIONAL & LOGIC TABLES (Tasks, Attendance, Grades, Comms)
-- -------------------------------------------------------------------------

CREATE TABLE task_list (
    task_id SERIAL PRIMARY KEY,
    context_id INT REFERENCES target_context(context_id),
    title VARCHAR(200) NOT NULL,
    estimated_duration_minutes INT NOT NULL,
    deadline TIMESTAMP -- example:
);

-- CREATE TABLE urgency_log (
--     urgency_id SERIAL PRIMARY KEY,
--     task_id INT REFERENCES task_list(task_id) ON DELETE CASCADE,
--     required_skill_keyword VARCHAR(100),
--     priority_level INT DEFAULT 1
-- );

CREATE TABLE attendance (
    attendance_id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(user_id),
    context_id INT REFERENCES target_context(context_id),
    attendance_status VARCHAR(50) NOT NULL,
    logged_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- CREATE TABLE grading_policies(
--     policy_id SERIAL PRIMARY KEY,
--     context_id INT REFERENCES target_context(context_id) ON DELETE CASCADE,
--     metric_name VARCHAR(100) NOT NULL, -- e.g., "Attendance", "Participation", "Assignments", "Exams", etc
--     weight DECIMAL(5,2) NOT NULL -- the weight of the metric in the overall grade calculation (e.g., 20.00 for 20%)
-- );

-- CREATE TABLE ge_records (
--     ge_record_id SERIAL PRIMARY KEY,
--     student_id INT REFERENCES student_profiles(student_id),
--     section_id INT REFERENCES ge_sections(section_id),
--     calculated_score_40 DECIMAL(5,2) DEFAULT 0.00
-- );

-- CREATE TABLE ge_scores (
--     ge_score_id SERIAL PRIMARY KEY,
--     ge_record_id INT REFERENCES ge_records(ge_record_id) ON DELETE CASCADE,
--     metric_name VARCHAR(100) NOT NULL, -- e.g., "Attendance", "Participation", "Assignments", "Exams", etc
--     raw_score DECIMAL(5,2) NOT NULL, -- the original score for the metric before any weighting or adjustments
--     max_score DECIMAL(5,2) NOT NULL -- the maximum possible score for the metric (e.g., 100 for percentage-based metrics)
-- );

CREATE TABLE task_records (
    task_record_id SERIAL PRIMARY KEY,
    task_id INT REFERENCES task_list(task_id) ON DELETE CASCADE,
    student_id INT REFERENCES student_profiles(student_id),
    actual_duration_minutes INT,
    energy_drain_score INT, -- e.g., a subjective score from 1 to 10 indicating how draining the task was for the student
    completion_status VARCHAR (50) DEFAULT 'Not Started' -- e.g., "Completed", "In Progress", "Not Started", etc
);

-- CREATE TABLE aevm_records (
--     aevm_record_id SERIAL PRIMARY KEY,
--     student_id INT REFERENCES student_profiles(student_id),
--     semester_id INT REFERENCES semesters(semester_id),
--     calculated_score_60 DECIMAL(5,2) DEFAULT 0.00
-- );

-- CREATE TABLE aevm_scores (
--     aevm_score_id SERIAL PRIMARY KEY,
--     aevm_record_id INT REFERENCES aevm_records(aevm_record_id) ON DELETE CASCADE,
--     metric_name VARCHAR(100) NOT NULL, -- e.g., "Team Attendance", "Task Completion", "Peer Evaluation", etc
--     raw_score DECIMAL(5,2) NOT NULL, -- the original score for the
--     max_score DECIMAL(5,2) NOT NULL -- the maximum possible score for the metric (e.g., 100 for percentage-based metrics)
-- );

CREATE TABLE announcements (
    announce_id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    expiry_date TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE announce_teams (
    announce_id INT REFERENCES announcements(announce_id) ON DELETE CASCADE,
    team_id INT REFERENCES teams(team_id) ON DELETE CASCADE,
    PRIMARY KEY (announce_id, team_id)
);


-- ADDED
CREATE TABLE announce_panata_groups (
    announce_id INT REFERENCES announcements(announce_id) ON DELETE CASCADE,
    panata_group_id INT REFERENCES panata_groups(panata_group_id) ON DELETE CASCADE,
    PRIMARY KEY (announce_id, panata_group_id)
);

CREATE TABLE announce_sections (
    announce_id INT REFERENCES announcements(announce_id) ON DELETE CASCADE,
    section_id INT REFERENCES ge_sections(section_id) ON DELETE CASCADE,
    PRIMARY KEY (announce_id, section_id)
);


-- ADDED: to allow announcements to be targeted to specific students based on their profiles, schedules, or other criteria, and for better organization of announcements based on their target audience.
CREATE TABLE announce_students (
    announce_id INT REFERENCES announcements(announce_id) ON DELETE CASCADE,
    student_id INT REFERENCES student_profiles(student_id) ON DELETE CASCADE,
    PRIMARY KEY (announce_id, student_id)
);


-- ALTER SCRIPTS
ALTER TABLE panata_groups 
ADD CONSTRAINT fk_panata_admin FOREIGN KEY (tagasubaybay_id) REFERENCES admin_profiles(admin_id) ON DELETE SET NULL,
ADD CONSTRAINT fk_panata_monitor FOREIGN KEY (monitor_id) REFERENCES student_profiles(student_id) ON DELETE SET NULL;

ALTER TABLE ge_sections
ADD CONSTRAINT fk_ge_section_monitor FOREIGN KEY (monitor_id) REFERENCES student_profiles(student_id) ON DELETE SET NULL;

ALTER TABLE teams
ADD CONSTRAINT fk_team_leader FOREIGN KEY (team_leader_id) REFERENCES student_profiles(student_id) ON DELETE SET NULL,
ADD CONSTRAINT fk_team_tagasubaybay FOREIGN KEY (team_tagasubaybay_id) REFERENCES admin_profiles(admin_id) ON DELETE SET NULL; 
