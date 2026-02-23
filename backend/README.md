# ChainConnect Hub - Backend API

Backend API for ChainConnect Hub - A Web3 Event Networking Follow-up Tool

## Features

- RESTful API for contact management
- SQLite database for data persistence
- AI message generation endpoints
- Search and filter functionality
- Reminder system for follow-ups

## API Endpoints

### Health Check
- `GET /health` - Check API status

### Contacts
- `GET /api/contacts` - Get all contacts for a user
- `GET /api/contacts/:id` - Get a specific contact
- `POST /api/contacts` - Create a new contact
- `PUT /api/contacts/:id` - Update a contact
- `DELETE /api/contacts/:id` - Delete a contact

### Search & Filter
- `GET /api/contacts/search/:query` - Search contacts
- `GET /api/contacts/reminders/upcoming` - Get upcoming reminders

### AI Features
- `POST /api/generate-message` - Generate AI follow-up message

## Database Schema

### Contacts Table
- `id` - Primary key
- `user_id` - User identifier
- `name` - Contact name (required)
- `twitter` - Twitter/X handle
- `email` - Email address
- `event` - Event/meetup name
- `date_met` - Date contact was met
- `notes` - Meeting notes
- `status` - Follow-up status (pending, sent, replied, scheduled)
- `generated_message` - AI-generated follow-up message
- `has_reminder` - Reminder flag
- `reminder_date` - Reminder date
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

## Technology Stack

- Node.js with ES Modules
- Express.js - Web framework
- SQLite3 - Database
- CORS - Cross-origin resource sharing
- Body Parser - Request parsing

## Configuration

- **Port**: 3000 (configurable via PORT environment variable)
- **Host**: 0.0.0.0 (listens on all network interfaces)
- **Database**: SQLite file-based database (database.db)

## Built By

**SulTanOfWeb3** - Web3 Community Builder

## License

MIT