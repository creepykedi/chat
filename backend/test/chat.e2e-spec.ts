/* eslint-disable */
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from './../src/app.module';
import { seedTestData } from './test-helpers';

// Use require for supertest to avoid TypeScript import issues
const request = require('supertest');

describe('Chat E2E Tests', () => {
  let app: INestApplication;

  beforeAll(async () => {
    console.log('[E2E TEST] Environment variables at test start:', {
      REDIS_HOST: process.env.REDIS_HOST,
      REDIS_PORT: process.env.REDIS_PORT,
      DB_HOST: process.env.DB_HOST,
      DB_PORT: process.env.DB_PORT,
      NODE_ENV: process.env.NODE_ENV,
    });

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

  it('should test basic endpoint', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect((res) => {
        expect(res.text).toMatch(/^Hello World! - Instance: (backend-\w+|backend-unknown|test-backend)$/);
      });
  });

  it('should login user', async () => {
    const mutation = `
      mutation {
        login(email: "vector@desp.me") {
          id
          email
          name
        }
      }
    `;

    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: mutation })
      .expect(200);

    expect(response.body.data.login).toBeDefined();
    expect(response.body.data.login.email).toBe('vector@desp.me');
  });

  it('should create chat, join, and send message', async () => {
    // Create chat
    const timestamp = Date.now();
    const createMutation = `
      mutation {
        createChat(name: "E2E Test Chat ${timestamp}") {
          id
          name
        }
      }
    `;

    const createResponse = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: createMutation })
      .expect(200);

    const chatId = createResponse.body.data.createChat.id;

    // Login user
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

    // Join chat
    const joinMutation = `
      mutation {
        joinChat(chatId: "${chatId}", userId: ${userId}) {
          id
          members {
            id
          }
        }
      }
    `;

    const joinResponse = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: joinMutation })
      .expect(200);

    expect(joinResponse.body.data.joinChat.members).toHaveLength(1);

    // Send message
    const messageMutation = `
      mutation {
        createMessage(input: {
          chatId: "${chatId}"
          content: "Hello from E2E test!"
          senderName: "Vector"
          senderEmail: "vector@desp.me"
        }) {
          id
          content
        }
      }
    `;

    const messageResponse = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: messageMutation })
      .expect(200);

    expect(messageResponse.body.data.createMessage.content).toBe('Hello from E2E test!');

    // Get messages
    const getQuery = `
      query {
        messages(chatId: "${chatId}") {
          id
          content
        }
      }
    `;

    const getResponse = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: getQuery })
      .expect(200);

    expect(getResponse.body.data.messages).toHaveLength(1);
    expect(getResponse.body.data.messages[0].content).toBe('Hello from E2E test!');
  });

  it('should test heartbeat functionality', async () => {
    // Login user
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
  });
});