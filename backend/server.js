import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import db from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
const corsOptions = {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['*'],
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'ChainConnect Hub API is running',
    timestamp: new Date().toISOString()
  });
});

// Get all contacts for a user
app.get('/api/contacts', (req, res) => {
  const userId = req.query.userId || 'default_user';
  
  db.all(
    'SELECT * FROM contacts WHERE user_id = ? ORDER BY created_at DESC',
    [userId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ contacts: rows });
    }
  );
});

// Get a single contact by ID
app.get('/api/contacts/:id', (req, res) => {
  const { id } = req.params;
  
  db.get('SELECT * FROM contacts WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    res.json({ contact: row });
  });
});

// Create a new contact
app.post('/api/contacts', (req, res) => {
  const {
    userId = 'default_user',
    name,
    twitter,
    email,
    event,
    dateMet,
    notes,
    status = 'pending',
    generatedMessage,
    hasReminder = false,
    reminderDate
  } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }

  const sql = `
    INSERT INTO contacts 
    (user_id, name, twitter, email, event, date_met, notes, status, generated_message, has_reminder, reminder_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(
    sql,
    [userId, name, twitter, email, event, dateMet, notes, status, generatedMessage, hasReminder ? 1 : 0, reminderDate],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      // Return the created contact
      db.get('SELECT * FROM contacts WHERE id = ?', [this.lastID], (err, row) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.status(201).json({ contact: row });
      });
    }
  );
});

// Update a contact
app.put('/api/contacts/:id', (req, res) => {
  const { id } = req.params;
  const {
    name,
    twitter,
    email,
    event,
    dateMet,
    notes,
    status,
    generatedMessage,
    hasReminder,
    reminderDate
  } = req.body;

  const sql = `
    UPDATE contacts 
    SET name = ?, twitter = ?, email = ?, event = ?, date_met = ?, 
        notes = ?, status = ?, generated_message = ?, has_reminder = ?, 
        reminder_date = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.run(
    sql,
    [name, twitter, email, event, dateMet, notes, status, generatedMessage, hasReminder ? 1 : 0, reminderDate, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Contact not found' });
      }

      // Return the updated contact
      db.get('SELECT * FROM contacts WHERE id = ?', [id], (err, row) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.json({ contact: row });
      });
    }
  );
});

// Delete a contact
app.delete('/api/contacts/:id', (req, res) => {
  const { id } = req.params;
  
  db.run('DELETE FROM contacts WHERE id = ?', [id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }
    
    res.json({ message: 'Contact deleted successfully' });
  });
});

// AI Message Generation endpoint (simulated)
app.post('/api/generate-message', (req, res) => {
  const { name, event, notes } = req.body;

  if (!name || !notes) {
    return res.status(400).json({ error: 'Name and notes are required' });
  }

  // Simulate AI processing delay
  setTimeout(() => {
    const templates = [
      `Hey ${name}! 👋\n\nIt was great connecting with you at ${event || 'the event'}! ${notes ? 'I really enjoyed our conversation about ' + notes.split(' ').slice(0, 10).join(' ') + '...' : ''}\n\nWould love to continue our discussion and explore potential collaboration opportunities. Are you free for a quick virtual coffee chat next week?\n\nLooking forward to staying in touch!\n\nBest,\nSulTanOfWeb3`,
      
      `Hi ${name}!\n\nReally enjoyed meeting you at ${event || 'the recent event'}. ${notes ? 'Your insights on ' + notes.split(' ').slice(0, 8).join(' ') + ' were fascinating!' : 'Our conversation was really insightful.'}\n\nI'd love to share some resources I mentioned and hear more about your work. Let me know if you're interested in a follow-up call!\n\nCheers,\nSulTanOfWeb3`,
      
      `Hey ${name}! 🚀\n\nGreat connecting at ${event || 'the meetup'}! ${notes ? notes.split('.')[0] + ' really resonated with me.' : 'I think there could be some interesting synergies between our projects.'}\n\nLet's schedule a time to dive deeper into how we might work together. What does your calendar look like?\n\nBest regards,\nSulTanOfWeb3`
    ];

    const message = templates[Math.floor(Math.random() * templates.length)];
    res.json({ message });
  }, 1500);
});

// Search contacts
app.get('/api/contacts/search/:query', (req, res) => {
  const { query } = req.params;
  const userId = req.query.userId || 'default_user';

  const sql = `
    SELECT * FROM contacts 
    WHERE user_id = ? AND (
      name LIKE ? OR 
      event LIKE ? OR 
      notes LIKE ? OR 
      twitter LIKE ?
    )
    ORDER BY created_at DESC
  `;

  const searchTerm = `%${query}%`;

  db.all(sql, [userId, searchTerm, searchTerm, searchTerm, searchTerm], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ contacts: rows });
  });
});

// Get contacts with reminders
app.get('/api/contacts/reminders/upcoming', (req, res) => {
  const userId = req.query.userId || 'default_user';
  
  db.all(
    `SELECT * FROM contacts 
     WHERE user_id = ? AND has_reminder = 1 AND reminder_date >= datetime('now')
     ORDER BY reminder_date ASC`,
    [userId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ contacts: rows });
    }
  );
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    error: 'Something went wrong!',
    message: err.message 
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`
╔════════════════════════════════════════════════╗
║     ChainConnect Hub API Server Running        ║
║                                                ║
║     Port: ${PORT}                                  ║
║     URL: http://0.0.0.0:${PORT}                    ║
║                                                ║
║     Built by SulTanOfWeb3                      ║
╚════════════════════════════════════════════════╝
  `);
});

export default app;