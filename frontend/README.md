# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

✅ Backend Implementation
Redis-based Online Status Service (online-status.service.ts):

Uses Redis with TTL (45 seconds) to track online users
Automatically marks users offline when heartbeat stops
Publishes status changes via Redis pub/sub for multi-instance support
GraphQL API Extensions:

Heartbeat Mutation: heartbeat(userId: ID!) - updates user's online status
User Status Subscription: userStatusChanged - broadcasts online/offline events
Dynamic isOnline Resolver: Checks Redis in real-time instead of database
Multi-Instance Support: Uses Redis pub/sub to synchronize online status across multiple backend instances

✅ Frontend Implementation
Heartbeat Hook (useHeartbeat.ts):

Sends heartbeat every 30 seconds to keep user online
Handles page visibility changes (pauses when tab is hidden)
Automatically manages user online status
Real-time Status Updates:

Subscribes to userStatusChanged events
Updates Apollo cache when users go online/offline
Reflects status changes immediately in the chat member list
Integrated with Chat Interface:

Automatically starts heartbeat when user enters chat
Displays real-time online status in user list
🔄 How It Works
When a user opens the chat:

Frontend starts sending heartbeat every 30 seconds
Backend marks user as online in Redis with 45-second TTL
Status change is broadcast to all connected clients
While user is active:

Heartbeat keeps refreshing the Redis TTL
User remains marked as online
When user leaves or becomes inactive:

Heartbeat stops or TTL expires
Redis automatically removes the online status
Backend publishes "offline" event to all clients
All connected users see the status change immediately
Real-time updates:

Online status changes are pushed via GraphQL subscriptions
UI updates instantly without page refresh
Works across multiple browser tabs and devices
🚀 Key Features
Fault-tolerant: Uses Redis TTL to handle crashed browsers/network issues
Scalable: Works with multiple backend instances via Redis pub/sub
Efficient: Only sends heartbeat when page is visible
Real-time: Instant status updates via GraphQL subscriptions
Battery-friendly: Pauses heartbeat when tab is hidden


Authentication Flow: ✅

User login via GraphQL mutation
Validation of returned user data
Heartbeat functionality for online status
Chat Management: ✅

Creating new chats
Joining chats
Leaving chats
Member management validation
Message Flow: ✅

Sending messages to chats
Retrieving messages from chats
Message ordering verification
Cross-chat isolation
Data Persistence: ✅

Verification that data persists correctly
Database integrity checks

describe('Complete Message Flow E2E', () => {
  // ✅ Login user and get authentication
  // ✅ Create chat and join it
  // ✅ Send message and verify storage
  // ✅ Retrieve messages and validate order
  // ✅ Test multiple messages with chronological ordering
  // ✅ Verify chat isolation (messages don't leak between chats)
  // ✅ Test leave chat functionality
});
E2E Test execution command:
docker-compose exec backend npm run test:e2e