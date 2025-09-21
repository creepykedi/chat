# Database Backups

This directory contains database backups and schema exports for the chat application.

## Files

- **`schema-and-data.sql`** - Complete database dump including schema and data
- **`schema-only.sql`** - Database schema only (tables, indexes, constraints)
- **`data-only.sql`** - Data only in INSERT statement format

## Usage

### Restore Complete Database
```bash
# Stop the application
docker-compose down

# Remove the database volume
docker volume rm chat_db-data

# Start only the database
docker-compose up db -d

# Wait for database to be ready, then restore
docker exec -i chat-db-1 psql -U postgres -d mydb < database/schema-and-data.sql
```

### Restore Schema Only
```bash
docker exec -i chat-db-1 psql -U postgres -d mydb < database/schema-only.sql
```

### Restore Data Only
```bash
docker exec -i chat-db-1 psql -U postgres -d mydb < database/data-only.sql
```
