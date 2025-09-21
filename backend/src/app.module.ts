import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GraphQLModule } from '@nestjs/graphql';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { Chat, Message } from './chats/chat.entity';
import { ChatsService } from './chats/chats.service';
import { ChatsResolver } from './chats/chat.resolver';
import { User } from './users/user.entity';
import { UsersService } from './users/users.service';
import { UsersResolver } from './users/users.resolver';
import { OnlineStatusService } from './users/online-status.service';
import { RedisPubSub } from 'graphql-redis-subscriptions';
import Redis from 'ioredis';

const REDIS_HOST = process.env.REDIS_HOST || 'localhost';
const REDIS_PORT = parseInt(process.env.REDIS_PORT || '6379', 10);
console.log(`[Redis] config host=${REDIS_HOST} port=${REDIS_PORT} (env vars: REDIS_HOST=${process.env.REDIS_HOST}, REDIS_PORT=${process.env.REDIS_PORT})`);
const publisher = new Redis({ host: REDIS_HOST, port: REDIS_PORT });
const subscriber = new Redis({ host: REDIS_HOST, port: REDIS_PORT });

publisher.on('connect', () => console.log('[Redis] publisher connected'));
publisher.on('ready', () => console.log('[Redis] publisher ready'));
publisher.on('error', (e) => console.error('[Redis] publisher error', e));
subscriber.on('connect', () => console.log('[Redis] subscriber connected'));
subscriber.on('ready', () => console.log('[Redis] subscriber ready'));
subscriber.on('error', (e) => console.error('[Redis] subscriber error', e));

const pubSub = new RedisPubSub({ publisher, subscriber });

// Create a dedicated Redis client for general operations
const redisClient = new Redis({ host: REDIS_HOST, port: REDIS_PORT });
redisClient.on('connect', () => console.log('[Redis] client connected'));
redisClient.on('ready', () => console.log('[Redis] client ready'));
redisClient.on('error', (e) => console.error('[Redis] client error', e));

// ioredis connects automatically on instantiation; no manual connect needed

@Module({
  imports: [
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      playground: true,
      subscriptions: {
        'graphql-ws': true,
      },
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT ?? '5432', 10),
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASS || 'postgres',
      database: process.env.DB_NAME || 'mydb',
      autoLoadEntities: true,
      entities: [Chat, Message, User],
      synchronize: true,
    }),
    TypeOrmModule.forFeature([Chat, Message, User]),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    ChatsService,
    ChatsResolver,
    UsersService,
    UsersResolver,
    OnlineStatusService,
    {
      provide: 'PUB_SUB',
      useValue: pubSub,
    },
    {
      provide: 'REDIS_CLIENT',
      useValue: redisClient,
    },
  ],
})
export class AppModule {}
