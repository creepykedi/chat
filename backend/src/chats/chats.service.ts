// generated code
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Chat } from './chat.entity';
import { Message } from './chat.entity';
import { User } from '../users/user.entity';

@Injectable()
export class ChatsService {
  constructor(
    @InjectRepository(Chat) private chatRepo: Repository<Chat>,
    @InjectRepository(Message) private messageRepo: Repository<Message>,
    @InjectRepository(User) private userRepo: Repository<User>,
  ) {}

  // Chats
  findAllChats() {
    return this.chatRepo.find({
      relations: ['messages', 'members'],
      order: { createdAt: 'DESC' },
    });
  }

  findChatById(id: string) {
    return this.chatRepo.findOne({
      where: { id },
      relations: ['messages', 'members'],
    });
  }

  createChat(name: string, description?: string) {
    const chat = this.chatRepo.create({
      name,
      description,
      members: [], // Initialize empty members array
    });
    return this.chatRepo.save(chat);
  }

  async joinChat(chatId: string, userId: number) {
    const chat = await this.chatRepo.findOne({
      where: { id: chatId },
      relations: ['members'],
    });
    const user = await this.userRepo.findOne({ where: { id: userId } });

    if (!chat || !user) {
      throw new Error('Chat or user not found');
    }

    if (!chat.members.find((member) => member.id === userId)) {
      chat.members.push(user);
      await this.chatRepo.save(chat);
    }

    return chat;
  }

  async leaveChat(chatId: string, userId: number) {
    // Convert both to strings for consistent comparison since GraphQL serializes IDs as strings
    const userIdStr = String(userId);

    const chat = await this.chatRepo.findOne({
      where: { id: chatId },
      relations: ['members'],
    });

    if (!chat) {
      throw new Error('Chat not found');
    }

    // Compare string representations to handle GraphQL ID serialization
    chat.members = chat.members.filter(
      (member) => String(member.id) !== userIdStr,
    );

    await this.chatRepo.save(chat);
    return chat;
  }

  // Messages
  findMessagesByChat(chatId: string) {
    return this.messageRepo.find({
      where: { chat: { id: chatId } },
      relations: ['chat'],
      order: { timestamp: 'ASC' },
    });
  }

  async createMessage(
    chatId: string,
    content: string,
    senderName: string,
    senderEmail: string,
  ) {
    const message = this.messageRepo.create({
      content,
      senderName,
      senderEmail,
      chat: { id: chatId } as Chat,
    });
    const saved = await this.messageRepo.save(message);
    // Ensure chat relation is loaded for subscription filtering/payload
    return this.messageRepo.findOne({
      where: { id: saved.id },
      relations: ['chat'],
    }) as Promise<Message>;
  }

  // Delete all chats and their messages
  async deleteAllChats() {
    // First delete all messages (due to foreign key constraints)
    const messageDeleteResult = await this.messageRepo.createQueryBuilder()
      .delete()
      .execute();
    
    // Then delete all chats
    const chatDeleteResult = await this.chatRepo.createQueryBuilder()
      .delete()
      .execute();
    
    return {
      deletedChats: chatDeleteResult.affected || 0,
      message: `Successfully deleted ${chatDeleteResult.affected || 0} chats and ${messageDeleteResult.affected || 0} messages`,
    };
  }

  // Delete a specific chat by ID
  async deleteChat(chatId: string) {
    // Messages will be deleted automatically due to cascade: true in the entity
    const result = await this.chatRepo.delete(chatId);
    
    if (result.affected === 0) {
      throw new Error('Chat not found');
    }
    
    return {
      message: `Chat ${chatId} deleted successfully`,
    };
  }
}
