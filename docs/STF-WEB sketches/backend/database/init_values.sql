-- =========================================================================
-- DATABASE SEED SCRIPT (DICTIONARIES & MASTER TABLES)
-- Run this AFTER your CREATE TABLE script.
-- =========================================================================

-- -------------------------------------------------------------------------
-- 1. ACAD STATUS
-- -------------------------------------------------------------------------
INSERT INTO acad_status (acad_status_name) VALUES
('Freshman'),
('Transferee'),
('Regular'),
('Irregular'),
('Suspended'),
('Graduating');

INSERT INTO user_status (status_name) VALUES
('Pending Access'),
('Active'),
('Suspended'),
('Archived / Inactive');

-- -------------------------------------------------------------------------
-- 2. ROLES & PERMISSIONS
-- -------------------------------------------------------------------------
INSERT INTO roles (role_name) VALUES
('Admin'),
('Student');

-- Adding some foundational permissions for your backend to check
INSERT INTO permissions (permission_name) VALUES
('manage_users'),
('manage_schedules'),
('manage_teams'),
('view_master_calendar'),
('create_tasks'),
('grade_students');

-- -------------------------------------------------------------------------
-- 3. DEPARTMENTS
-- -------------------------------------------------------------------------
INSERT INTO departments (dept_name) VALUES
('Accountancy'),
('Agriculture'),
('Arts and Sciences'),
('Business Administration'),
('Communication'),
('Computer Studies'),
('Criminology'),
('Education'),
('Engineering and Architecture'),
('International Relations'),
('Law'),
('Medical Technology'),
('Medicine'),
('Midwifery'),
('Music'),
('Nursing'),
('Physical Therapy'),
('Respiratory Therapy');

-- -------------------------------------------------------------------------
-- 4. COURSES (Dynamically linked to Departments)
-- -------------------------------------------------------------------------
INSERT INTO courses (dept_id, course_name) VALUES
-- Accountancy
((SELECT dept_id FROM departments WHERE dept_name = 'Accountancy'), 'BS- Accountancy'),
((SELECT dept_id FROM departments WHERE dept_name = 'Accountancy'), 'BS- Accounting Information System'),

-- Agriculture
((SELECT dept_id FROM departments WHERE dept_name = 'Agriculture'), 'BS- Agriculture'),

-- Arts and Sciences
((SELECT dept_id FROM departments WHERE dept_name = 'Arts and Sciences'), 'BA- Economics'),
((SELECT dept_id FROM departments WHERE dept_name = 'Arts and Sciences'), 'BS- Psychology'),
((SELECT dept_id FROM departments WHERE dept_name = 'Arts and Sciences'), 'BA- Public Administration'),
((SELECT dept_id FROM departments WHERE dept_name = 'Arts and Sciences'), 'BS- Biology'),
((SELECT dept_id FROM departments WHERE dept_name = 'Arts and Sciences'), 'AB- Political Science'),

-- Business Administration
((SELECT dept_id FROM departments WHERE dept_name = 'Business Administration'), 'BS- Real Estate Management'),
((SELECT dept_id FROM departments WHERE dept_name = 'Business Administration'), 'BSBA- Marketing Management'),
((SELECT dept_id FROM departments WHERE dept_name = 'Business Administration'), 'BSBA- Human Resource Development and Management'),
((SELECT dept_id FROM departments WHERE dept_name = 'Business Administration'), 'BSBA- Legal Management'),
((SELECT dept_id FROM departments WHERE dept_name = 'Business Administration'), 'BS- Entrepreneur'),
((SELECT dept_id FROM departments WHERE dept_name = 'Business Administration'), 'BSBA- Financial Management'),

-- Communication
((SELECT dept_id FROM departments WHERE dept_name = 'Communication'), 'BA- Communication'),
((SELECT dept_id FROM departments WHERE dept_name = 'Communication'), 'BA- Broadcasting'),
((SELECT dept_id FROM departments WHERE dept_name = 'Communication'), 'BA- Journalism'),

-- Computer Studies
((SELECT dept_id FROM departments WHERE dept_name = 'Computer Studies'), 'Bachelor of Library Information Science'),
((SELECT dept_id FROM departments WHERE dept_name = 'Computer Studies'), 'BS- Information Technology'),
((SELECT dept_id FROM departments WHERE dept_name = 'Computer Studies'), 'BS- Information Systems'),
((SELECT dept_id FROM departments WHERE dept_name = 'Computer Studies'), 'BSEMC- Game Development'),
((SELECT dept_id FROM departments WHERE dept_name = 'Computer Studies'), 'BSEMC- Digital Animation'),
((SELECT dept_id FROM departments WHERE dept_name = 'Computer Studies'), 'BS- Computer Science'),

-- Criminology
((SELECT dept_id FROM departments WHERE dept_name = 'Criminology'), 'BS- Criminology'),

-- Education
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BSEd- Filipino'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BSEd- Mathematics'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BSEd- Biological Sciences'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BSEd- Physical Sciences'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BEEd- General Sciences'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BEEd- Special Education'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BEEd- Content Courses'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BSEd- Technology and Livelihood Education'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BEEd- Pre-School Education'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BSEd- MAPE'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BSEd- English'),
((SELECT dept_id FROM departments WHERE dept_name = 'Education'), 'BSEd- Social Studies'),

-- Engineering and Architecture
((SELECT dept_id FROM departments WHERE dept_name = 'Engineering and Architecture'), 'BS- Astronomy'),
((SELECT dept_id FROM departments WHERE dept_name = 'Engineering and Architecture'), 'BS- Industrial Engineering'),
((SELECT dept_id FROM departments WHERE dept_name = 'Engineering and Architecture'), 'BS- Mechanical Engineering'),
((SELECT dept_id FROM departments WHERE dept_name = 'Engineering and Architecture'), 'BS- Architecture'),
((SELECT dept_id FROM departments WHERE dept_name = 'Engineering and Architecture'), 'BS- Electronics Communication Engineering'),
((SELECT dept_id FROM departments WHERE dept_name = 'Engineering and Architecture'), 'BS- Electrical Engineering'),
((SELECT dept_id FROM departments WHERE dept_name = 'Engineering and Architecture'), 'BS- Civil Engineering'),

-- International Relations
((SELECT dept_id FROM departments WHERE dept_name = 'International Relations'), 'BA- Foreign Service'),

-- Law
((SELECT dept_id FROM departments WHERE dept_name = 'Law'), 'Law'),

-- Medical Technology
((SELECT dept_id FROM departments WHERE dept_name = 'Medical Technology'), 'BS- Medical Technology'),

-- Medicine
((SELECT dept_id FROM departments WHERE dept_name = 'Medicine'), 'Medicine'),

-- Midwifery
((SELECT dept_id FROM departments WHERE dept_name = 'Midwifery'), 'BS- Midwifery'),

-- Music
((SELECT dept_id FROM departments WHERE dept_name = 'Music'), 'Music Preparatory and Extended Studies'),
((SELECT dept_id FROM departments WHERE dept_name = 'Music'), 'BM- Choral Conducting'),
((SELECT dept_id FROM departments WHERE dept_name = 'Music'), 'BM- Piano'),
((SELECT dept_id FROM departments WHERE dept_name = 'Music'), 'BM- Voice'),
((SELECT dept_id FROM departments WHERE dept_name = 'Music'), 'BM- Music Education'),

-- Nursing
((SELECT dept_id FROM departments WHERE dept_name = 'Nursing'), 'BS- Nursing'),

-- Physical Therapy
((SELECT dept_id FROM departments WHERE dept_name = 'Physical Therapy'), 'BS- Physical Therapy'),

-- Respiratory Therapy
((SELECT dept_id FROM departments WHERE dept_name = 'Respiratory Therapy'), 'BS- Respiratory Therapy');

-- -------------------------------------------------------------------------
-- 5. GE SUBJECTS
-- -------------------------------------------------------------------------
INSERT INTO ge_subjects (subject_name) VALUES
('Art Appreciation'),
('Contemporary World'),
('Dalumat sa Filipino'),
('Ethics'),
('Filipino sa Iba''t ibang Disiplina'),
('Kontekstwalisadong Filipino'),
('Mathematics in the Modern World'),
('NSTP 1'),
('NSTP 2'),
('People and the Earth''s Ecosystem'),
('PE 1'),
('PE 2'),
('PE 3'),
('PE 4'),
('Philippine Indigenous Communities'),
('Philippine Literature'),
('Purposive Communication'),
('Readings in Philippine History'),
('Rizal'),
('Science, Technology, and Society'),
('Sinesoyedad at Pelikula'),
('Sosyedad at Literatura'),
('Understanding the Self');

-- -------------------------------------------------------------------------
-- 6. PANATA GROUPS
-- -------------------------------------------------------------------------
-- Note: monitor_id and tagasubaybay_id are left NULL until you insert actual Users
INSERT INTO panata_groups (panata_group_name) VALUES
('CAS1'), ('CAS2'), ('CAS3'), ('CAS4'),
('CBA1'), ('CBA2'),
('CEA1'), ('CEA2'), ('CEA3'),
('CED-COM1'),
('CICS1'), ('CICS2'), ('CICS3'), ('CICS4'), ('CICS5'),
('CMT1'), ('CMT2'), ('CMT3'),
('COA1'), ('COA2'), ('COA3'),
('COC1'), ('COC2'),
('CON-CRT-CPT-CMW1'),
('SOIR1');


-- -------------------------------------------------------------------------
-- 7. TEAMS
-- -------------------------------------------------------------------------
-- Note: leader_id and tagasubaybay_id are left NULL until actual users exist
INSERT INTO teams (team_name, team_description) VALUES
('Music', 'In charge of musical arrangements and performances'),
('Choir', 'Vocal ensemble for events and performances'),
('Livestream', 'Manages live broadcasting and OBS software'),
('Video', 'Handles videography and post-production'),
('Photography', 'Official event photographers and documentation'),
('DGA', 'Digital Graphics and Animation'),
('Writer', 'Handles scripts, articles, and documentation'),
('Production', 'Overall stage, floor, and technical direction');


-- -------------------------------------------------------------------------
-- 8. SEMESTERS
-- -------------------------------------------------------------------------
INSERT INTO semesters (term_name, start_date, end_date, is_current) VALUES
('1st Semester 2026-2027', '2026-08-10', '2026-12-20', TRUE),
('2nd Semester 2026-2027', '2027-01-15', '2027-05-30', FALSE),
('Summer 2027', '2027-06-15', '2027-07-30', FALSE);

-- -------------------------------------------------------------------------
-- 9. LOCATIONS & VENUES (Placeholder Examples)
-- -------------------------------------------------------------------------
INSERT INTO locations (location_name, location_cluster) VALUES
('Main Campus', 'Cluster A'),
('Main SOM Campus', 'Cluster A'),
('Main PSB Campus', 'Cluster A'),
('City Annex', 'Cluster B'),
('Outside Campus', 'Cluster C'),
('Virtual', 'Cluster D');

INSERT INTO venues (venue_name, location_id, capacity) VALUES
('University Hall', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 500),
('MPH PSB Building', (SELECT location_id FROM locations WHERE location_name = 'Main PSB Campus'), 30),
('Open Grounds', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 1000),
('Library AVR', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 20),
('School Gymnasium', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 200),
('Computer Lab 1', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 40),
('Room 233 IS Building', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 30),
('Room 234 IS Building', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 30),
('Room 235 IS Building', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 30),
('Room 236 IS Building', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 30),
('Room 237 IS Building', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 30),
('Room 412 Main Building', (SELECT location_id FROM locations WHERE location_name = 'Main Campus'), 30),
('Room 218 SOM Building', (SELECT location_id FROM locations WHERE location_name = 'Main SOM Campus'), 30),
('Museum Office', (SELECT location_id FROM locations WHERE location_name = 'City Annex'), 35),
('National Museum', (SELECT location_id FROM locations WHERE location_name = 'City Annex'), 100),
('Virtual Meeting Room', (SELECT location_id FROM locations WHERE location_name = 'Virtual'), 1000);