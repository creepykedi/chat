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

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect((res) => {
        expect(res.text).toMatch(/^Hello World! - Instance: (backend-\w+|backend-unknown)$/);
      });
  });

  describe('Authentication', () => {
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
  });

  describe('Chat Flow', () => {
    let chatId: string;
    let userId: number;

    it('should create chat and join', async () => {
      // Create chat
      const timestamp = Date.now();
      const createMutation = `
        mutation {
          createChat(name: "Test Chat ${timestamp}") {
            id
            name
          }
        }
      `;

      const createResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: createMutation })
        .expect(200);

      chatId = createResponse.body.data.createChat.id;
      expect(chatId).toBeDefined();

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

      userId = loginResponse.body.data.login.id;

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
    });

    it('should send and receive message', async () => {
      // Send message
      const messageMutation = `
        mutation {
          createMessage(input: {
            chatId: "${chatId}"
            content: "Hello E2E!"
            senderName: "Vector"
            senderEmail: "vector@desp.me"
          }) {
            id
            content
            senderName
          }
        }
      `;

      const messageResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: messageMutation })
        .expect(200);

      expect(messageResponse.body.data.createMessage.content).toBe('Hello E2E!');

      // Get messages
      const getQuery = `
        query {
          messages(chatId: "${chatId}") {
            id
            content
            senderName
          }
        }
      `;

      const getResponse = await request(app.getHttpServer())
        .post('/graphql')
        .send({ query: getQuery })
        .expect(200);

      expect(getResponse.body.data.messages).toHaveLength(1);
      expect(getResponse.body.data.messages[0].content).toBe('Hello E2E!');
    });
  });
});