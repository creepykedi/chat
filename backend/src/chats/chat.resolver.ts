//generated code
import { Resolver, Query, Mutation, Args, ID, Subscription } from '@nestjs/graphql';
import { ChatsService } from './chats.service';
import { Chat, Message } from './chat.entity';
import { CreateMessageInput } from './dto/create-message.input';
import { DeleteResponse } from './dto/delete-response.dto';
import { Inject } from '@nestjs/common';
import { RedisPubSub } from 'graphql-redis-subscriptions';

@Resolver(() => Chat)
export class ChatsResolver {
  constructor(
    private readonly chatsService: ChatsService,
    @Inject('PUB_SUB') private pubSub: RedisPubSub,
  ) {}

  @Query(() => [Chat])
  chats() {
    const instanceId = process.env.INSTANCE_ID || 'backend-unknown';
    console.log(`[${instanceId}] Chats query request received`);
    return this.chatsService.findAllChats();
  }

  @Query(() => Chat, { nullable: true })
  chat(@Args('id', { type: () => ID }) id: string) {
    return this.chatsService.findChatById(id);
  }

  @Mutation(() => Chat)
  createChat(@Args('name') name: string, @Args('description', { nullable: true }) description?: string) {
    const instanceId = process.env.INSTANCE_ID || 'backend-unknown';
    console.log(`[${instanceId}] CreateChat mutation request received for chat: ${name}`);
    return this.chatsService.createChat(name, description);
  }

  @Mutation(() => Chat)
  joinChat(@Args('chatId', { type: () => ID }) chatId: string, @Args('userId', { type: () => ID }) userId: number) {
    return this.chatsService.joinChat(chatId, userId);
  }

  @Mutation(() => Chat)
  leaveChat(@Args('chatId', { type: () => ID }) chatId: string, @Args('userId', { type: () => ID }) userId: number) {
    console.log(`[Resolver] leaveChat called with chatId: ${chatId} (type: ${typeof chatId}), userId: ${userId} (type: ${typeof userId})`);
    return this.chatsService.leaveChat(chatId, userId);
  }

  @Query(() => [Message])
  messages(@Args('chatId', { type: () => ID }) chatId: string) {
    return this.chatsService.findMessagesByChat(chatId);
  }

  @Mutation(() => Message)
  async createMessage(@Args('input') input: CreateMessageInput) {
    const message = await this.chatsService.createMessage(input.chatId, input.content, input.senderName, input.senderEmail);
    // Publish to a per-chat channel to avoid filter issues
    const channel = `messageAdded:${input.chatId}`;
    console.log('[PubSub] publish', channel, 'payloadId=', message.id);
    await this.pubSub.publish(channel, { messageAdded: message });
    return message;
  }

  @Subscription(() => Message)
  messageAdded(@Args('chatId') chatId: string) {
    // Subscribe to the specific chat channel
    const channel = `messageAdded:${chatId}`;
    console.log('[PubSub] subscribe', channel);
    return this.pubSub.asyncIterator(channel);
  }

  @Mutation(() => DeleteResponse)
  async deleteAllChats() {
    const instanceId = process.env.INSTANCE_ID || 'backend-unknown';
    console.log(`[${instanceId}] DeleteAllChats mutation request received`);
    return this.chatsService.deleteAllChats();
  }

  @Mutation(() => DeleteResponse)
  async deleteChat(@Args('id', { type: () => ID }) id: string) {
    const instanceId = process.env.INSTANCE_ID || 'backend-unknown';
    console.log(`[${instanceId}] DeleteChat mutation request received for chat: ${id}`);
    return this.chatsService.deleteChat(id);
  }
}
