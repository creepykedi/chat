/* eslint-disable */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from './../src/app.module';
import { seedTestData } from './test-helpers';

// Use proper supertest import
const request = require('supertest');

describe('Chat Application E2E Tests', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    
    // Seed the test user that tests expect to exist
    await seedTestData(app);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Basic API Health', () => {
    it('/ (GET)', () => {
      return request(app.getHttpServer())
        .get('/')
        .expect(200)
        .expect((res) => {
          expect(res.text).toMatch(/^Hello World! - Instance: (backend-\w+|backend-unknown|test-backend)$/);
        });
    });
  });

  describe('Authentication Flow', () => {
    it('should login user with valid email', async () => {
      const loginMutation = `
        mutation {
          login(email: "vector@desp.me") {
            id
            email
            name
            isOnline
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: loginMutation })
        .expect(200);

      expect(response.body.data.login).toBeDefined();
      expect(response.body.data.login.email).toBe('vector@desp.me');
      expect(response.body.data.login.name).toBe('Vector');
      expect(response.body.data.login.id).toBeDefined();
    });

    it('should return null for non-existent user', async () => {
      const loginMutation = `
        mutation {
          login(email: "nonexistent@test.com") {
            id
            email
            name
            isOnline
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: loginMutation })
        .expect(200);

      expect(response.body.data.login).toBeNull();
    });
  });

  describe('Heartbeat and Online Status', () => {
    it('should update user online status via heartbeat', async () => {
      // First get a user
      const loginMutation = `
        mutation {
          login(email: "vector@desp.me") {
            id
            email
            name
            isOnline
          }
        }
      `;

      const loginResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: loginMutation })
        .expect(200);

      const userId = loginResponse.body.data.login.id;

      // Send heartbeat
      const heartbeatMutation = `
        mutation {
          heartbeat(userId: ${userId})
        }
      `;

      const heartbeatResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: heartbeatMutation })
        .expect(200);

      expect(heartbeatResponse.body.data.heartbeat).toBe(true);

      // Verify user is now online
      const usersQuery = `
        query {
          users {
            id
            email
            name
            isOnline
          }
        }
      `;

      const usersResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: usersQuery })
        .expect(200);

      const user = usersResponse.body.data.users.find((u: any) => u.id === userId);
      expect(user.isOnline).toBe(true);
    });
  });

  describe('Chat Management', () => {
    it('should create a new chat', async () => {
      const timestamp = Date.now();
      const createChatMutation = `
        mutation {
          createChat(name: "E2E Test Chat ${timestamp}", description: "A chat created during E2E testing") {
            id
            name
            description
            members {
              id
              name
            }
            createdAt
          }
        }
      `;

      const response = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: createChatMutation })
        .expect(200);

      // Log the response for debugging
      if (response.body.errors) {
        console.log('GraphQL Errors:', JSON.stringify(response.body.errors, null, 2));
      }
      if (!response.body.data?.createChat) {
        console.log('Response body:', JSON.stringify(response.body, null, 2));
      }

      expect(response.body.data?.createChat).toBeDefined();
      expect(response.body.data.createChat.name).toBe(`E2E Test Chat ${timestamp}`);
      expect(response.body.data.createChat.description).toBe('A chat created during E2E testing');
      expect(response.body.data.createChat.id).toBeDefined();
      expect(response.body.data.createChat.members).toEqual([]);
    });

    it('should allow user to join a chat', async () => {
      // First create a chat
      const timestamp = Date.now();
      const createChatMutation = `
        mutation {
          createChat(name: "Join Test Chat ${timestamp}") {
            id
            name
          }
        }
      `;

      const createResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: createChatMutation })
        .expect(200);

      const chatId = createResponse.body.data.createChat.id;

      // Get a user to join
      const loginMutation = `
        mutation {
          login(email: "vector@desp.me") {
            id
          }
        }
      `;

      const loginResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: loginMutation })
        .expect(200);

      const userId = loginResponse.body.data.login.id;

      // Join the chat
      const joinChatMutation = `
        mutation {
          joinChat(chatId: "${chatId}", userId: ${userId}) {
            id
            name
            members {
              id
              name
              email
            }
          }
        }
      `;

      const joinResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: joinChatMutation })
        .expect(200);

      expect(joinResponse.body.data.joinChat.members).toHaveLength(1);
      expect(joinResponse.body.data.joinChat.members[0].id).toBe(userId);
      expect(joinResponse.body.data.joinChat.members[0].email).toBe('vector@desp.me');
    });

    it('should allow user to leave a chat', async () => {
      // Create chat and join it first
      const timestamp = Date.now();
      const createChatMutation = `
        mutation {
          createChat(name: "Leave Test Chat ${timestamp}") {
            id
          }
        }
      `;

      const createResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: createChatMutation })
        .expect(200);

      const chatId = createResponse.body.data.createChat.id;

      const loginMutation = `
        mutation {
          login(email: "vector@desp.me") {
            id
          }
        }
      `;

      const loginResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: loginMutation })
        .expect(200);

      const userId = loginResponse.body.data.login.id;

      // Join the chat
      const joinChatMutation = `
        mutation {
          joinChat(chatId: "${chatId}", userId: ${userId}) {
            id
            members {
              id
            }
          }
        }
      `;

      await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: joinChatMutation })
        .expect(200);

      // Now leave the chat
      const leaveChatMutation = `
        mutation {
          leaveChat(chatId: "${chatId}", userId: ${userId}) {
            id
            members {
              id
            }
          }
        }
      `;

      const leaveResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: leaveChatMutation })
        .expect(200);

      expect(leaveResponse.body.data.leaveChat.members).toHaveLength(0);
    });
  });

  describe('Complete Message Flow E2E', () => {
    let chatId: string;
    let userId: number;
    let userEmail: string;
    let userName: string;

    beforeEach(async () => {
      // Setup: Create a chat and login user for each test
      const timestamp = Date.now() + Math.random(); // Ensure uniqueness even in fast execution
      const createChatMutation = `
        mutation {
          createChat(name: "Message Test Chat ${timestamp}", description: "Chat for message testing") {
            id
            name
          }
        }
      `;

      const createResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: createChatMutation })
        .expect(200);

      chatId = createResponse.body.data.createChat.id;

      const loginMutation = `
        mutation {
          login(email: "vector@desp.me") {
            id
            email
            name
          }
        }
      `;

      const loginResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: loginMutation })
        .expect(200);

      userId = loginResponse.body.data.login.id;
      userEmail = loginResponse.body.data.login.email;
      userName = loginResponse.body.data.login.name;

      // Join the chat
      const joinChatMutation = `
        mutation {
          joinChat(chatId: "${chatId}", userId: ${userId}) {
            id
          }
        }
      `;

      await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: joinChatMutation })
        .expect(200);
    });

    it('should send and retrieve messages in a chat', async () => {
      // Send a message
      const createMessageMutation = `
        mutation {
          createMessage(input: {
            chatId: "${chatId}"
            content: "Hello from E2E test!"
            senderName: "${userName}"
            senderEmail: "${userEmail}"
          }) {
            id
            content
            senderName
            senderEmail
            timestamp
            isRead
          }
        }
      `;

      const messageResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: createMessageMutation })
        .expect(200);

      const createdMessage = messageResponse.body.data.createMessage;
      expect(createdMessage.content).toBe('Hello from E2E test!');
      expect(createdMessage.senderName).toBe(userName);
      expect(createdMessage.senderEmail).toBe(userEmail);
      expect(createdMessage.id).toBeDefined();
      expect(createdMessage.timestamp).toBeDefined();
      expect(createdMessage.isRead).toBe(false);

      // Retrieve messages from the chat
      const getMessagesQuery = `
        query {
          messages(chatId: "${chatId}") {
            id
            content
            senderName
            senderEmail
            timestamp
            isRead
          }
        }
      `;

      const messagesResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: getMessagesQuery })
        .expect(200);

      const messages = messagesResponse.body.data.messages;
      expect(messages).toHaveLength(1);
      expect(messages[0].content).toBe('Hello from E2E test!');
      expect(messages[0].senderName).toBe(userName);
      expect(messages[0].id).toBe(createdMessage.id);
    });

    it('should handle multiple messages in correct order', async () => {
      const messages = [
        'First message',
        'Second message',
        'Third message'
      ];

      // Send multiple messages
      for (const messageContent of messages) {
        const createMessageMutation = `
          mutation {
            createMessage(input: {
              chatId: "${chatId}"
              content: "${messageContent}"
              senderName: "${userName}"
              senderEmail: "${userEmail}"
            }) {
              id
              content
              timestamp
            }
          }
        `;

        await request(app.getHttpServer())
          .post('/graphql')
          .send({ query: createMessageMutation })
          .expect(200);

        // Small delay to ensure timestamp ordering
        await new Promise(resolve => setTimeout(resolve, 10));
      }

      // Retrieve all messages
      const getMessagesQuery = `
        query {
          messages(chatId: "${chatId}") {
            id
            content
            timestamp
          }
        }
      `;

      const messagesResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: getMessagesQuery })
        .expect(200);

      const retrievedMessages = messagesResponse.body.data.messages;
      expect(retrievedMessages).toHaveLength(3);
      
      // Log timestamp values for debugging
      console.log('Retrieved messages:', retrievedMessages.map((m: any) => ({ content: m.content, timestamp: m.timestamp, timestampType: typeof m.timestamp })));
      
      // Messages should be in chronological order (ASC)
      expect(retrievedMessages[0].content).toBe('First message');
      expect(retrievedMessages[1].content).toBe('Second message');
      expect(retrievedMessages[2].content).toBe('Third message');

      // Verify timestamps are in ascending order
      const timestamps = retrievedMessages.map((m: any) => {
        // Handle different timestamp formats
        if (typeof m.timestamp === 'string') {
          // Try parsing as Unix timestamp (milliseconds) first
          const numTimestamp = parseInt(m.timestamp, 10);
          if (!isNaN(numTimestamp) && numTimestamp > 1000000000000) { // Valid Unix timestamp
            return numTimestamp;
          }
          // Fall back to date parsing
          return new Date(m.timestamp).getTime();
        } else if (typeof m.timestamp === 'number') {
          return m.timestamp;
        } else if (m.timestamp && typeof m.timestamp === 'object') {
          return new Date(m.timestamp).getTime();
        }
        return Date.now(); // fallback
      });
      console.log('Parsed timestamps:', timestamps);
      
      for (let i = 1; i < timestamps.length; i++) {
        expect(timestamps[i]).toBeGreaterThanOrEqual(timestamps[i - 1]);
      }
    });

    it('should maintain message isolation between different chats', async () => {
      // Create second chat
      const timestamp = Date.now();
      const createSecondChatMutation = `
        mutation {
          createChat(name: "Second Test Chat ${timestamp}") {
            id
          }
        }
      `;

      const secondChatResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: createSecondChatMutation })
        .expect(200);

      const secondChatId = secondChatResponse.body.data.createChat.id;

      // Join second chat
      const joinSecondChatMutation = `
        mutation {
          joinChat(chatId: "${secondChatId}", userId: ${userId}) {
            id
          }
        }
      `;

      await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: joinSecondChatMutation })
        .expect(200);

      // Send message to first chat
      const firstChatMessageMutation = `
        mutation {
          createMessage(input: {
            chatId: "${chatId}"
            content: "Message for first chat"
            senderName: "${userName}"
            senderEmail: "${userEmail}"
          }) {
            id
          }
        }
      `;

      await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: firstChatMessageMutation })
        .expect(200);

      // Send message to second chat
      const secondChatMessageMutation = `
        mutation {
          createMessage(input: {
            chatId: "${secondChatId}"
            content: "Message for second chat"
            senderName: "${userName}"
            senderEmail: "${userEmail}"
          }) {
            id
          }
        }
      `;

      await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: secondChatMessageMutation })
        .expect(200);

      // Verify first chat has only its message
      const firstChatMessagesQuery = `
        query {
          messages(chatId: "${chatId}") {
            content
          }
        }
      `;

      const firstChatMessages = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: firstChatMessagesQuery })
        .expect(200);

      expect(firstChatMessages.body.data.messages).toHaveLength(1);
      expect(firstChatMessages.body.data.messages[0].content).toBe('Message for first chat');

      // Verify second chat has only its message
      const secondChatMessagesQuery = `
        query {
          messages(chatId: "${secondChatId}") {
            content
          }
        }
      `;

      const secondChatMessages = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: secondChatMessagesQuery })
        .expect(200);

      expect(secondChatMessages.body.data.messages).toHaveLength(1);
      expect(secondChatMessages.body.data.messages[0].content).toBe('Message for second chat');
    });
  });

  describe('Data Persistence and Integrity', () => {
    it('should persist data across application lifecycle', async () => {
      // Create chat and send message
      const timestamp = Date.now();
      const createChatMutation = `
        mutation {
          createChat(name: "Persistence Test Chat ${timestamp}") {
            id
          }
        }
      `;

      const createResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: createChatMutation })
        .expect(200);

      const chatId = createResponse.body.data.createChat.id;

      const loginMutation = `
        mutation {
          login(email: "vector@desp.me") {
            id
            email
            name
          }
        }
      `;

      const loginResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: loginMutation })
        .expect(200);

      const { id: userId, email: userEmail, name: userName } = loginResponse.body.data.login;

      const joinChatMutation = `
        mutation {
          joinChat(chatId: "${chatId}", userId: ${userId}) {
            id
          }
        }
      `;

      await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: joinChatMutation })
        .expect(200);

      const createMessageMutation = `
        mutation {
          createMessage(input: {
            chatId: "${chatId}"
            content: "Persistent message"
            senderName: "${userName}"
            senderEmail: "${userEmail}"
          }) {
            id
          }
        }
      `;

      const messageResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: createMessageMutation })
        .expect(200);

      const messageId = messageResponse.body.data.createMessage.id;

      // Query the data back to ensure it's properly stored
      const getAllDataQuery = `
        query {
          chats {
            id
            name
            members {
              id
              name
              email
            }
            messages {
              id
              content
              senderName
            }
          }
        }
      `;

      const dataResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: getAllDataQuery })
        .expect(200);

      const chats = dataResponse.body.data.chats;
      const testChat = chats.find((chat: any) => chat.id === chatId);
      
      expect(testChat).toBeDefined();
      expect(testChat.name).toBe(`Persistence Test Chat ${timestamp}`);
      expect(testChat.members).toHaveLength(1);
      expect(testChat.members[0].email).toBe(userEmail);
      expect(testChat.messages).toHaveLength(1);
      expect(testChat.messages[0].content).toBe('Persistent message');
      expect(testChat.messages[0].id).toBe(messageId);
    });
  });
});
