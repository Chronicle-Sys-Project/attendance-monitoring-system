# FOR AUTH:

- Transactions: Since you have a user_teams table, the registration must use BEGIN and COMMIT. If the team assignment fails but the user creation succeeds, you'll end up with "ghost" users who belong to no team.
- Security: Always use httpOnly and SameSite: 'Strict' (as you did) to prevent XSS and CSRF attacks.
- The Swap: In your original code, you had (res, req). Express always expects (request, response). If you swap them, res.status will fail because req doesn't have that method.

The current implementation handles the basics of secure entry:

* **Domain Restriction:** Only emails ending in `@neu.edu.ph` are accepted.
* **Secure Storage:** Passwords are salted and hashed using `bcryptjs`.
* **Session Management:** JWT tokens are stored in  **HTTP-Only Cookies** , preventing client-side script access (XSS protection).
* **Role-Based Access Control (RBAC):** Middleware distinguishes between `student` and `admin` roles to protect sensitive coordination tools.




## Production Architecture (The "Final" Vision)

To meet the specific requirements of the STF organization, the registration flow must transition into a  **3-Layer Condition System** :

### Layer 1: Institutional Verification

The system validates the `@neu.edu.ph` domain immediately upon the first input.

### Layer 2: The "MD" Clearing House

A critical addition to the `users` table: a `is_md_enabled` boolean.

* **Logic:** Even if a student has a valid email, they cannot register unless an Admin has pre-verified them (manually or via a pre-approved list) as part of the "MD" (Ministry/Department) setting.

### Layer 3: Redundancy Check

Cross-referencing the database to see if the student is a **Returning/Old Student** vs. a  **New/Transferee Student** .

* **Old Students:** Fetch existing data (name, college, course) to avoid manual input errors.
* **New Students:** Trigger the "General Info Survey" (Page 2).


## Final Auth Workflow Summary

* **Step 1:** User enters @neu.edu.ph email.
* **Step 2:** System checks `is_md_enabled`. If `false`, access is denied (Redirect to "Contact your coordinator").
* **Step 3:** Password creation (Page 1).
* **Step 4:** Metadata Survey (Page 2) - Bypassed/Pre-filled for "Old Students."
* **Step 5:** JWT Issued -> Dashboard Access.
