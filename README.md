
# Chat Application  Overview

## Deployment

### Running with Docker

You can run the chat application using Docker for both single-instance (development) and multi-instance (production-like) setups.

#### Single Instance (Development)

```bash
docker-compose up
```

This command starts all required services (backend, PostgreSQL, Redis, frontend) in a single instance mode.

#### Multi-Instance (Production-like)

```bash
docker-compose -f docker-compose.multi.yml up
```

This command launches multiple backend instances behind HAProxy for load balancing and high availability.

#### Stopping Services

To stop and remove containers:

```bash
docker-compose down
# or for multi-instance
docker-compose -f docker-compose.multi.yml down
```

## Usage

1. Click add new user. Create name and email
2. Click login and login using email created
3. Go to chat and create new chat
4. Join new chat
5. Create more users and login in private tab
6. Join same channel and start chatting

Optionally can use ready data by loading db data copy:

for data only
```bash
docker exec -i chat-db-1 psql -U postgres -d mydb < database/data-only.sql
```

or schema + data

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
 more info in **database/README**



## System Architecture

### Multi-Instance Backend Design
- **3 NestJS Backend Instances** (`backend-1`, `backend-2`, `backend-3`)
- **Stateless Design**: Each instance can handle any request independently
- **Horizontal Scaling**: Add/remove instances without service disruption
- **Environment Variables**: `INSTANCE_ID` for request tracing and debugging

### Load Balancing (HAProxy)
- **Round-Robin Distribution**: HTTP/GraphQL requests distributed evenly across backends
- **Session Affinity**: WebSocket connections stick to same backend instance (source-based)
- **Health Monitoring**: Continuous health checks on all backend instances
- **Ports**:
  - `:3000` - Main GraphQL HTTP load balancer
  - `:3001` - WebSocket load balancer 
  - `:8080` - HAProxy statistics dashboard

### Real-Time Communication
- **GraphQL Subscriptions**: Real-time message delivery via WebSockets
- **Redis Pub/Sub**: Cross-instance message synchronization
- **Message Broadcasting**: Messages published to Redis channels, delivered to all connected clients
- **Online Status**: Real-time user presence tracking across all instances

### Data Layer
- **PostgreSQL Database**: Shared persistent storage for all instances
- **Redis Cache**: 
  - Pub/Sub messaging between backend instances
  - Session data and online user tracking
  - Real-time synchronization of chat state

### Communication Flow
1. **Client → HAProxy** (port 3000): GraphQL mutations/queries
2. **HAProxy → Backend Instance**: Round-robin request distribution
3. **Backend → Redis**: Publish messages to channels
4. **Redis → All Backend Instances**: Broadcast to subscribers
5. **Backend → WebSocket Clients**: Real-time message delivery

### Chat Features
- **Multi-Chat Support**: Users can join/leave multiple chat rooms
- **Real-Time Messaging**: Instant message delivery via GraphQL subscriptions
- **User Authentication**: Saved through localstorage
- **Heartbeat Mechanism**: Online status tracking and presence updates
- **Message Persistence**: All messages stored in PostgreSQL

### High Availability Features
- **Fault Tolerance**: Single backend failure doesn't affect service
- **Zero-Downtime Scaling**: Add/remove instances without interruption
- **Health Monitoring**: Automatic backend health detection
- **Load Distribution**: Even traffic distribution prevents bottlenecks

### Key Technologies
- **Backend**: NestJS (TypeScript), GraphQL (Apollo), TypeORM
- **Database**: PostgreSQL 16
- **Cache/Pub-Sub**: Redis 7
- **Load Balancer**: HAProxy 2.8
- **Frontend**: Vite + React (TypeScript)
- **Containerization**: Docker + Docker Compose

### Deployment
- **Multi-Instance**: `docker-compose -f docker-compose.multi.yml up`
- **Single Instance**: `docker-compose up` (development)
- **Production Ready**: Configurable instance count and resource allocation

### Limitations
- **Authentication**: No real authentication against passwords - passwords omitted to reduce complexity. No secure systems like JWT in place - login is just email lookup without password verification
- **Authorization**: Anyone can create a new user and chat and login with publically available data - to reduce complexity
- **Session Persistence**: Session of logged user stored in localStorage which is not ideal, again to reduce complexity
- **No Monitoring**: Comprehensive monitoring and logging is absent due to time limitations. There are simple health check endpoints that can be triggered on start
- **No Auto Restart**: To reduce complexity there's no services like Kubernetes with auto restart on failure; no recovery mechanisms in case of failure
- **Main DB in Docker**: Just for the sake of ease of deployment for demonstration
- **Frontend**: some irrelevant user scenarios might be available due to time contraints. No read/unread messages mechanism for same reason

### Trade-offs
- **Services**: Chats and users are separate services within the app but not completely separate microservices - given the requirement of NestJS instead of Express made sense to me
- **Shared Database**: All instances share one database for simplicity rather than database sharding/replication



#### Additional Notes

- Ensure Docker and Docker Compose are installed on your system.
- Configuration (such as environment variables) can be adjusted in the `.env` file.
- For custom instance counts or resource allocation, edit the relevant `docker-compose` YAML files.
- Access the GraphQL Playground at [http://localhost:3000/graphql](http://localhost:3000/graphql) after startup.



## Testing

### Running Tests in Docker

**Unit tests**
To run the backend tests inside the Docker environment, use the following command:

```bash
docker-compose exec backend npm run test
```

For multi-instance setups, you can run tests against any backend container (e.g., `backend-1`):

```bash
docker-compose -f docker-compose.multi.yml exec backend-1 npm run test
```

This will execute the Jest test suite inside the selected backend container.

**End-to-end tests**
to run isolated end-to-end tests

```bash
.\test-db.ps1 -Action start
.\test-db.ps1 -Action test
```

or for multi-instance:
```bash
Start-Sleep -Seconds 15; docker-compose -f docker-compose.multi.yml exec backend-1 npm run test 
```

### What is Tested

The test suite covers core backend functionality, including:

- **API Endpoints**: Verifies that the main REST and GraphQL endpoints respond as expected.
- **User Authentication**: Checks user login and session handling.
- **Heartbeat Mechanism**: Ensures online status and presence updates work correctly.
- **Chat Operations**: Tests chat creation, message sending, and message persistence.
- **Real-Time Messaging**: Validates GraphQL subscriptions and Redis Pub/Sub integration for real-time updates.
- **Health Checks**: Confirms that health endpoints are available for monitoring.

Test files are located alongside their respective modules (e.g., `app.controller.spec.ts`). All tests are written using Jest and TypeScript.

### End-to-End Test Coverage

The E2E test suite provides comprehensive validation of the entire chat application workflow:

#### Authentication Flow Tests
- **User Login**: Validates email-based authentication for existing users (`vector@desp.me`)
- **Invalid User Handling**: Confirms proper null response for non-existent email addresses
- **User Data Validation**: Verifies returned user objects contain correct ID, email, name, and online status

#### Chat Lifecycle Tests
- **Chat Creation**: Tests GraphQL mutation for creating new chats with names and descriptions
- **Chat Joining**: Validates users can join existing chats and member lists are updated correctly
- **Multi-Chat Support**: Ensures users can participate in multiple chats simultaneously
- **Chat Isolation**: Verifies messages sent to one chat don't appear in others

#### Message Flow Tests
- **Message Creation**: Tests complete message sending with content, sender info, and timestamps
- **Message Retrieval**: Validates query functionality for getting chat messages
- **Message Ordering**: Ensures messages appear in correct chronological order
- **Message Persistence**: Confirms messages are stored and retrievable across sessions
- **Multi-Message Handling**: Tests sending and receiving multiple messages in sequence

#### Real-Time Features Tests
- **Heartbeat Functionality**: Validates user online status updates via heartbeat mutations
- **Presence Management**: Tests user online/offline status tracking and queries
- **Session Handling**: Ensures proper user session state management

#### Data Persistence & Integrity Tests
- **Cross-Session Persistence**: Validates data survives application lifecycle events
- **Database Consistency**: Ensures data integrity across chat operations
- **Error Handling**: Tests proper responses to invalid operations

#### Integration Tests
- **GraphQL Schema Validation**: Confirms all mutations and queries work as expected
- **Database Integration**: Tests TypeORM entity relationships and operations
- **Multi-Instance Compatibility**: Validates functionality across multiple backend instances

Test Results:

✅ should test basic endpoint (25 ms)
✅ should login user (35 ms)
✅ should send heartbeat (12 ms)
✅ should create chat and send message (98 ms)