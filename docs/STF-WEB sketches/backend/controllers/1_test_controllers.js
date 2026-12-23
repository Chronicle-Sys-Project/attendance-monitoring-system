import { db } from '../configs/db.js';

// CRUD operations

// Create
export const createTestData = async (req, res) => {
    const { name, email, password, phone_number, tg_username } = req.body;

    if (!name || !email || !password || !phone_number || !tg_username) {
        return res.status(400).json({ error: 'All fields are required' });
    }

    try {
        const result = await db.query(
            'INSERT INTO test_table (name, email, password, phone_number, tg_username) VALUES ($1, $2, $3, $4, $5) RETURNING *',
            [name, email, password, phone_number, tg_username]
        );
        console.log('Created test data:', result.rows[0]);
        res.status(201).json({ success: true, data: result.rows[0] });
    }
    catch (error) {
        console.error('Error creating test data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// Read
export const getTestData = async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM test_table');
        console.log('Fetched test data:', result.rows);
        res.status(200).json({ success: true, data: result.rows });
    }
    catch (error) {
        console.error('Error fetching test data:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
}

// Update
export const updateTestData = async (req, res) => {
    const { id } = req.params;
    const { name, email, password, phone_number, tg_username} = req.body;

    try {
        const updated_data = await db.query(
            'UPDATE test_table SET name = $1, email = $2, password = $3, phone_number = $4, tg_username = $5 WHERE id = $6 RETURNING *',
            [name, email, password, phone_number, tg_username, id]
        );
        console.log('Updated test data:', updated_data.rows[0]);
        res.status(200).json({ success: true, data: updated_data.rows[0] });

        if (updated_data.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Data not found' });
        }
    }
    catch (error) {
        console.error('Error updating test data:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
}
        

// Delete
export const deleteTestData = async (req, res) => {
    const { id } = req.params;

    try {
        const deleted_data = await db.query(
            'DELETE FROM test_table WHERE id = $1 RETURNING *',
            [id]
        );
        if (deleted_data.rowCount === 0) {
            return res.status(404).json({ success: false, error: 'Data not found' });
        }

        console.log('Deleted test data:', deleted_data.rows[0]);
        res.status(200).json({ success: true, data: deleted_data.rows[0] });
    }
    catch (error) {
        console.error('Error deleting test data:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });   
    }
}