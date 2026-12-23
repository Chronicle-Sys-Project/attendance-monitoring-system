-- Note: Uncomment the next two lines ONLY if you need to nuke and reset the database
DROP SCHEMA IF EXISTS public CASCADE;
CREATE SCHEMA public ;

-- =========================================================
-- STF-NEU MVP DATABASE INITIALIZATION SCRIPT
-- PostgreSQL / NeonDB
-- Version: MVP Schema Final
-- =========================================================
--
-- IMPLEMENTATION POLICY:
-- - MVP schema only
-- - NO views yet
-- - NO procedures yet
-- - NO triggers yet
-- - NO RLS yet
-- - Preserve all POST-MVP flags in comments
--
-- =========================================================



-- =========================================================
-- CATEGORY 1 — USER MANAGEMENT & ACCESS CONTROL
-- =========================================================

CREATE TABLE user_status_def (
    user_status_id SERIAL PRIMARY KEY,
    status_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE users (
    user_id SERIAL PRIMARY KEY,

    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,

    full_name VARCHAR(255) NOT NULL,

    sex VARCHAR(10) NOT NULL
        CHECK (sex IN ('M', 'F')),

    birthday DATE NOT NULL,

    phone_num VARCHAR(20) NOT NULL,
    tg_username VARCHAR(100),

    user_status_id INT NOT NULL
        REFERENCES user_status_def(user_status_id),

    formal_pic_url VARCHAR(500),

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

    deleted_at TIMESTAMP
);

CREATE TABLE roles (
    role_id SERIAL PRIMARY KEY,
    role_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE user_roles (
    user_id INT NOT NULL
        REFERENCES users(user_id),

    role_id INT NOT NULL
        REFERENCES roles(role_id),

    PRIMARY KEY (user_id, role_id)
);

CREATE TABLE permissions (
    permission_id SERIAL PRIMARY KEY,
    action_name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE role_permissions (
    role_id INT NOT NULL
        REFERENCES roles(role_id),

    permission_id INT NOT NULL
        REFERENCES permissions(permission_id),

    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE student_profiles (
    student_id SERIAL PRIMARY KEY,

    user_id INT NOT NULL UNIQUE
        REFERENCES users(user_id),

    course VARCHAR(100) NOT NULL,
    dept VARCHAR(100) NOT NULL,

    current_year_level INT NOT NULL
        CHECK (current_year_level BETWEEN 1 AND 6)
);

CREATE TABLE admin_profiles (
    admin_id SERIAL PRIMARY KEY,

    user_id INT NOT NULL UNIQUE
        REFERENCES users(user_id),

    office_location VARCHAR(255)
);


-- =========================================================
-- CATEGORY 2 — SCHEDULING & VENUE MANAGEMENT
-- =========================================================

CREATE TABLE venues (
    venue_id SERIAL PRIMARY KEY,

    venue_name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,

    capacity INT NOT NULL
        CHECK (capacity > 0),

    deleted_at TIMESTAMP
);

CREATE TABLE time_block_categories (
    category_id SERIAL PRIMARY KEY,

    category_name VARCHAR(100) NOT NULL,

    is_hard_constraint BOOLEAN NOT NULL DEFAULT FALSE,

    conflict_behavior VARCHAR(10) NOT NULL DEFAULT 'WARN'
        CHECK (conflict_behavior IN ('BLOCK', 'WARN', 'ALLOW')),

    constraint_scope VARCHAR(10) NOT NULL
        CHECK (constraint_scope IN ('PERSONAL', 'VENUE', 'GROUP')),

    notes TEXT
);


-- =========================================================
-- CATEGORY 3 — TASK & ANNOUNCEMENT MANAGEMENT
-- =========================================================

CREATE TABLE task_status_def (
    task_status_id SERIAL PRIMARY KEY,
    status_name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE schedule_type_def (
    schedule_type_id SERIAL PRIMARY KEY,
    type_name VARCHAR(100) NOT NULL UNIQUE
);


-- =========================================================
-- CATEGORY 4 — EVENT MANAGEMENT
-- =========================================================

CREATE TABLE event_status_def (
    event_status_id SERIAL PRIMARY KEY,
    status_name VARCHAR(50) NOT NULL UNIQUE
);


-- =========================================================
-- CATEGORY 5 — PANATA GROUP MANAGEMENT
-- =========================================================

CREATE TABLE panata_role_defs (
    panata_role_id SERIAL PRIMARY KEY,

    role_name VARCHAR(100) NOT NULL UNIQUE,

    notes TEXT
);

CREATE TABLE panata_group (
    panata_group_id SERIAL PRIMARY KEY,

    dept_name VARCHAR(100) NOT NULL,
    group_name VARCHAR(100) NOT NULL,

    tagasubaybay_id INT
        REFERENCES users(user_id),

    monitor_id INT
        REFERENCES users(user_id),

    asst_monitor_id INT
        REFERENCES users(user_id),

    deleted_at TIMESTAMP
);

CREATE TABLE panata_group_members (
    member_id SERIAL PRIMARY KEY,

    student_user_id INT NOT NULL
        REFERENCES users(user_id),

    panata_group_id INT NOT NULL
        REFERENCES panata_group(panata_group_id),

    panata_role_id INT NOT NULL
        REFERENCES panata_role_defs(panata_role_id),

    join_date DATE NOT NULL DEFAULT CURRENT_DATE,

    UNIQUE (student_user_id, panata_group_id)
);

CREATE TABLE panata_schedule (
    panata_sched_id SERIAL PRIMARY KEY,

    panata_group_id INT NOT NULL
        REFERENCES panata_group(panata_group_id),

    venue_id INT NOT NULL
        REFERENCES venues(venue_id),

    day_of_week VARCHAR(3) NOT NULL
        CHECK (day_of_week IN (
            'MON', 'TUE', 'WED',
            'THU', 'FRI', 'SAT', 'SUN'
        )),

    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    CHECK (end_time > start_time)
);


-- =========================================================
-- CATEGORY 6 — TEAM MANAGEMENT
-- =========================================================

CREATE TABLE team (
    team_id SERIAL PRIMARY KEY,

    team_name VARCHAR(255) NOT NULL,

    requires_audition BOOLEAN NOT NULL DEFAULT FALSE,

    coordinator_id INT
        REFERENCES users(user_id),

    deleted_at TIMESTAMP
);

CREATE TABLE team_role_defs (
    team_role_id SERIAL PRIMARY KEY,

    team_id INT NOT NULL
        REFERENCES team(team_id),

    role_name VARCHAR(100) NOT NULL,

    notes TEXT,

    UNIQUE (team_id, role_name)
);

CREATE TABLE team_members (
    member_id SERIAL PRIMARY KEY,

    student_user_id INT NOT NULL
        REFERENCES users(user_id),

    team_id INT NOT NULL
        REFERENCES team(team_id),

    team_role_id INT NOT NULL
        REFERENCES team_role_defs(team_role_id),

    join_date DATE NOT NULL DEFAULT CURRENT_DATE,

    leave_date DATE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    CHECK (
        leave_date IS NULL
        OR leave_date >= join_date
    )
);


-- =========================================================
-- CATEGORY 7 — ACADEMIC / SUBJECT MANAGEMENT
-- =========================================================

CREATE TABLE ge_subject (
    subject_id SERIAL PRIMARY KEY,

    subject_name VARCHAR(255) NOT NULL,

    teacher_user_id INT
        REFERENCES users(user_id)
);

CREATE TABLE ge_section (
    section_id SERIAL PRIMARY KEY,

    subject_id INT NOT NULL
        REFERENCES ge_subject(subject_id),

    venue_id INT NOT NULL
        REFERENCES venues(venue_id),

    day_of_week VARCHAR(3) NOT NULL
        CHECK (day_of_week IN (
            'MON', 'TUE', 'WED',
            'THU', 'FRI', 'SAT', 'SUN'
        )),

    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    section_label VARCHAR(50) NOT NULL,

    capacity INT
        CHECK (capacity IS NULL OR capacity > 0),

    academic_year VARCHAR(20) NOT NULL,

    semester VARCHAR(10) NOT NULL
        CHECK (semester IN ('1ST', '2ND', 'SUMMER')),

    CHECK (end_time > start_time)
);

CREATE TABLE ge_subject_request (
    request_id SERIAL PRIMARY KEY,

    subject_id INT NOT NULL
        REFERENCES ge_subject(subject_id),

    user_id INT NOT NULL
        REFERENCES users(user_id),

    request_status VARCHAR(10) NOT NULL DEFAULT 'PENDING'
        CHECK (request_status IN (
            'PENDING',
            'ASSIGNED',
            'REJECTED'
        )),

    requested_at TIMESTAMP NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, subject_id)
);

CREATE TABLE student_section_enrollments (
    enrollment_id SERIAL PRIMARY KEY,

    user_id INT NOT NULL
        REFERENCES users(user_id),

    section_id INT NOT NULL
        REFERENCES ge_section(section_id),

    enrollment_status VARCHAR(10) NOT NULL DEFAULT 'ACTIVE'
        CHECK (enrollment_status IN (
            'ACTIVE',
            'DROPPED',
            'COMPLETED'
        )),

    assigned_at TIMESTAMP NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, section_id)
);


-- =========================================================
-- CATEGORY 8 — ATTENDANCE MANAGEMENT
-- =========================================================

CREATE TABLE attendance_status_def (
    att_status_id SERIAL PRIMARY KEY,
    status_name VARCHAR(50) NOT NULL UNIQUE
);


-- =========================================================
-- CATEGORY 9 — CONTEXT & LINKING SYSTEM
-- =========================================================
--
-- POST-MVP FLAG:
-- Joint targeting may later replace XOR design
-- with bridge tables.
--
-- DO NOT MODIFY FOR MVP.
--
-- =========================================================

CREATE TABLE target_context (
    context_id SERIAL PRIMARY KEY,

    context_type VARCHAR(10) NOT NULL
        CHECK (context_type IN (
            'GENERAL',
            'TEAM',
            'PANATA',
            'SECTION'
        )),

    team_id INT
        REFERENCES team(team_id),

    panata_sched_id INT
        REFERENCES panata_schedule(panata_sched_id),

    section_id INT
        REFERENCES ge_section(section_id),

    CONSTRAINT chk_exactly_one_context CHECK (

        (
            context_type = 'GENERAL'
            AND team_id IS NULL
            AND panata_sched_id IS NULL
            AND section_id IS NULL
        )

        OR

        (
            context_type != 'GENERAL'
            AND
            (
                (CASE WHEN team_id IS NOT NULL THEN 1 ELSE 0 END)
                +
                (CASE WHEN panata_sched_id IS NOT NULL THEN 1 ELSE 0 END)
                +
                (CASE WHEN section_id IS NOT NULL THEN 1 ELSE 0 END)
            ) = 1
        )
    )
);


-- =========================================================
-- USER SCHEDULES
-- (depends on GE_SECTION existing)
-- =========================================================

CREATE TABLE user_schedules (
    sched_id SERIAL PRIMARY KEY,

    user_id INT NOT NULL
        REFERENCES users(user_id),

    category_id INT NOT NULL
        REFERENCES time_block_categories(category_id),

    section_id INT
        REFERENCES ge_section(section_id),

    venue_id INT NOT NULL
        REFERENCES venues(venue_id),

    label VARCHAR(255) NOT NULL,

    day_of_week VARCHAR(3) NOT NULL
        CHECK (day_of_week IN (
            'MON', 'TUE', 'WED',
            'THU', 'FRI', 'SAT', 'SUN'
        )),

    start_time TIME NOT NULL,
    end_time TIME NOT NULL,

    effective_start_date DATE NOT NULL,

    effective_end_date DATE,

    schedule_source VARCHAR(15) NOT NULL DEFAULT 'MANUAL'
        CHECK (schedule_source IN (
            'MANUAL',
            'MAJOR',
            'GE_SECTION',
            'PANATA',
            'TEAM'
        )),

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    CHECK (end_time > start_time)
);


-- =========================================================
-- TASK TABLES
-- =========================================================

CREATE TABLE task_list (
    task_id SERIAL PRIMARY KEY,

    author_user_id INT NOT NULL
        REFERENCES users(user_id),

    context_id INT NOT NULL
        REFERENCES target_context(context_id),

    title VARCHAR(255) NOT NULL,

    deadline_datetime TIMESTAMP NOT NULL,

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

    deleted_at TIMESTAMP
);

CREATE TABLE task_records (
    task_record_id SERIAL PRIMARY KEY,

    task_id INT NOT NULL
        REFERENCES task_list(task_id),

    user_id INT NOT NULL
        REFERENCES users(user_id),

    task_status_id INT NOT NULL
        REFERENCES task_status_def(task_status_id),

    score DECIMAL(5,2),

    submitted_datetime TIMESTAMP,

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

    UNIQUE (task_id, user_id)
);


-- =========================================================
-- ANNOUNCEMENT TABLE
-- =========================================================

CREATE TABLE announcement (
    announce_id SERIAL PRIMARY KEY,

    author_id INT NOT NULL
        REFERENCES users(user_id),

    title VARCHAR(255) NOT NULL,

    content TEXT NOT NULL,

    expiry_datetime TIMESTAMP,

    schedule_type_id INT
        REFERENCES schedule_type_def(schedule_type_id),

    context_id INT NOT NULL
        REFERENCES target_context(context_id),

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

    deleted_at TIMESTAMP
);


-- =========================================================
-- EVENT TABLES
-- =========================================================

CREATE TABLE events_master (
    event_id SERIAL PRIMARY KEY,

    venue_id INT NOT NULL
        REFERENCES venues(venue_id),

    context_id INT NOT NULL
        REFERENCES target_context(context_id),

    title VARCHAR(255) NOT NULL,

    description TEXT,

    scheduled_start_datetime TIMESTAMP NOT NULL,
    scheduled_end_datetime TIMESTAMP NOT NULL,

    event_status_id INT NOT NULL
        REFERENCES event_status_def(event_status_id),

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

    deleted_at TIMESTAMP,

    CHECK (
        scheduled_end_datetime
        > scheduled_start_datetime
    )
);

CREATE TABLE event_attendees (
    event_id INT NOT NULL
        REFERENCES events_master(event_id),

    user_id INT NOT NULL
        REFERENCES users(user_id),

    attendance_status_id INT NOT NULL
        REFERENCES attendance_status_def(att_status_id),

    PRIMARY KEY (event_id, user_id)
);


-- =========================================================
-- ATTENDANCE RECORDS
-- =========================================================

CREATE TABLE attendance_records (
    attendance_id SERIAL PRIMARY KEY,

    context_id INT NOT NULL
        REFERENCES target_context(context_id),

    user_id INT NOT NULL
        REFERENCES users(user_id),

    attendance_status_id INT NOT NULL
        REFERENCES attendance_status_def(att_status_id),

    marked_by_user_id INT NOT NULL
        REFERENCES users(user_id),

    session_datetime TIMESTAMP NOT NULL,

    created_at TIMESTAMP NOT NULL DEFAULT NOW(),

    UNIQUE (
        context_id,
        user_id,
        session_datetime
    )
);


-- =========================================================
-- PARTIAL UNIQUE INDEXES
-- =========================================================

CREATE UNIQUE INDEX idx_team_members_active_unique
ON team_members(student_user_id, team_id)
WHERE is_active = TRUE;


-- =========================================================
-- SOFT DELETE INDEXES
-- =========================================================

CREATE INDEX idx_users_deleted
ON users(user_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_venues_deleted
ON venues(venue_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_events_deleted
ON events_master(event_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_task_list_deleted
ON task_list(task_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_announcement_deleted
ON announcement(announce_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_team_deleted
ON team(team_id)
WHERE deleted_at IS NULL;

CREATE INDEX idx_panata_group_deleted
ON panata_group(panata_group_id)
WHERE deleted_at IS NULL;


-- =========================================================
-- SCHEDULE / CONFLICT INDEXES
-- =========================================================

CREATE INDEX idx_user_schedules_conflict
ON user_schedules (
    user_id,
    day_of_week,
    start_time,
    end_time
)
WHERE effective_end_date IS NULL;

CREATE INDEX idx_user_schedules_heatmap
ON user_schedules (
    day_of_week,
    start_time,
    end_time
)
WHERE effective_end_date IS NULL;


-- =========================================================
-- TARGET CONTEXT ROUTING INDEXES
-- =========================================================

CREATE INDEX idx_target_context_team
ON target_context(team_id)
WHERE team_id IS NOT NULL;

CREATE INDEX idx_target_context_panata
ON target_context(panata_sched_id)
WHERE panata_sched_id IS NOT NULL;

CREATE INDEX idx_target_context_section
ON target_context(section_id)
WHERE section_id IS NOT NULL;


-- =========================================================
-- MEMBERSHIP LOOKUP INDEXES
-- =========================================================

CREATE INDEX idx_team_members_active
ON team_members(student_user_id)
WHERE is_active = TRUE;


-- =========================================================
-- SEED DATA
-- =========================================================

-- USER STATUS

INSERT INTO user_status_def (status_name)
VALUES
('ACTIVE'),
('INACTIVE'),
('SUSPENDED');


-- ROLES

INSERT INTO roles (role_name)
VALUES
('SUPER_ADMIN'),
('ADMIN'),
('STUDENT'),
('MONITOR'),
('TAGASUBAYBAY');


-- TASK STATUS

INSERT INTO task_status_def (status_name)
VALUES
('PENDING'),
('SUBMITTED'),
('GRADED'),
('LATE'),
('MISSING');


-- EVENT STATUS

INSERT INTO event_status_def (status_name)
VALUES
('DRAFT'),
('PUBLISHED'),
('ONGOING'),
('COMPLETED'),
('CANCELLED');


-- ATTENDANCE STATUS

INSERT INTO attendance_status_def (status_name)
VALUES
('PRESENT'),
('ABSENT'),
('LATE'),
('EXCUSED');


-- SCHEDULE TYPES

INSERT INTO schedule_type_def (type_name)
VALUES
('IMMEDIATE'),
('SCHEDULED'),
('RECURRING');


-- TIME BLOCK CATEGORIES

INSERT INTO time_block_categories (
    category_name,
    is_hard_constraint,
    conflict_behavior,
    constraint_scope,
    notes
)
VALUES
(
    'Class Schedule',
    TRUE,
    'BLOCK',
    'PERSONAL',
    'Academic class schedule'
),
(
    'Panata Session',
    TRUE,
    'BLOCK',
    'PERSONAL',
    'Official Panata schedule'
),
(
    'Team Practice',
    FALSE,
    'WARN',
    'GROUP',
    'Team practice or rehearsal'
),
(
    'Personal Block',
    FALSE,
    'WARN',
    'PERSONAL',
    'User-defined personal schedule block'
),
(
    'Venue Reserved',
    TRUE,
    'BLOCK',
    'VENUE',
    'Venue reservation lock'
);


-- PANATA ROLE DEFINITIONS

INSERT INTO panata_role_defs (
    role_name,
    notes
)
VALUES
('Member', NULL),
('Monitor', NULL),
('Assistant Monitor', NULL),
('Tagasubaybay', NULL);


-- =========================================================
-- REQUIRED GENERAL CONTEXT SEED
-- =========================================================
--
-- CRITICAL MVP DESIGN:
-- GENERAL is represented by a REAL ROW,
-- not NULL context.
--
-- POST-MVP REVIEW REQUIRED
--
-- =========================================================

INSERT INTO target_context (
    context_type,
    team_id,
    panata_sched_id,
    section_id
)
VALUES (
    'GENERAL',
    NULL,
    NULL,
    NULL
);



-- =======================================

CREATE TABLE form_templates (
    form_id SERIAL PRIMARY KEY,
    context_id INT NOT NULL REFERENCES target_context(context_id),
    title VARCHAR(255) NOT NULL,
    template_json JSONB NOT NULL, -- Defines fields, types (text, quiz, scale), options
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP DEFAULT NULL
);

CREATE TABLE form_responses (
    response_id SERIAL PRIMARY KEY,
    form_id INT NOT NULL REFERENCES form_templates(form_id),
    user_id INT NOT NULL REFERENCES users(user_id),
    response_json JSONB NOT NULL, -- Stores raw user input mapped to template fields
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE membership_requests (
    request_id SERIAL PRIMARY KEY,
    user_id INT NOT NULL REFERENCES users(user_id),
    context_id INT NOT NULL REFERENCES target_context(context_id), -- Identifies the target Team, GE, or Panata
    request_type VARCHAR(50) NOT NULL, -- e.g., 'JOIN_TEAM', 'SWITCH_GE', 'DROP_GE'
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED'
    metadata_changes JSONB DEFAULT NULL, -- Stores secondary details (e.g., reason, old_context_id)
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE content_blueprints (
    blueprint_id SERIAL PRIMARY KEY,
    author_user_id INT NOT NULL REFERENCES users(user_id),
    blueprint_type VARCHAR(20) NOT NULL, -- 'ANNOUNCEMENT' or 'TASK'
    blueprint_name VARCHAR(100) NOT NULL, -- e.g., 'Typhoon Class Suspension Notice'
    
    -- Stores the reusable text payloads, default titles, or scoring bounds
    blueprint_payload JSONB NOT NULL, 
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP DEFAULT NULL
);

-- =========================================================
-- END OF INIT SCRIPT
-- =========================================================