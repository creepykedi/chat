import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChatsService } from './chats.service';
import { Chat, Message } from './chat.entity';
import { User } from '../users/user.entity';

describe('ChatsService', () => {
  let service: ChatsService;
  let chatRepository: Repository<Chat>;
  let userRepository: Repository<User>;
  let messageRepository: Repository<Message>;

  // Mock repositories
  const mockChatRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockMessageRepository = {
    find: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ChatsService,
        {
          provide: getRepositoryToken(Chat),
          useValue: mockChatRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Message),
          useValue: mockMessageRepository,
        },
      ],
    }).compile();

    service = module.get<ChatsService>(ChatsService);
    chatRepository = module.get<Repository<Chat>>(getRepositoryToken(Chat));
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    messageRepository = module.get<Repository<Message>>(getRepositoryToken(Message));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('joinChat', () => {
    it('should add user to chat when user is not already a member', async () => {
      // Arrange
      const chatId = 'test-chat-id';
      const userId = 1;
      
      const mockUser: User = {
        id: 1,
        email: 'test@test.com',
        name: 'Test User',
        isOnline: false,
        chats: [],
      };

      const mockChat: Chat = {
        id: chatId,
        name: 'Test Chat',
        description: 'Test Description',
        members: [], // Initially empty
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockChatRepository.findOne.mockResolvedValue(mockChat);
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockChatRepository.save.mockResolvedValue({
        ...mockChat,
        members: [mockUser],
      });

      // Act
      const result = await service.joinChat(chatId, userId);

      // Assert
      expect(mockChatRepository.findOne).toHaveBeenCalledWith({
        where: { id: chatId },
        relations: ['members'],
      });
      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { id: userId },
      });
      expect(mockChat.members).toContain(mockUser);
      expect(mockChatRepository.save).toHaveBeenCalledWith(mockChat);
      expect(result.members).toContain(mockUser);
    });

    it('should not add user if already a member', async () => {
      // Arrange
      const chatId = 'test-chat-id';
      const userId = 1;
      
      const mockUser: User = {
        id: 1,
        email: 'test@test.com',
        name: 'Test User',
        isOnline: false,
        chats: [],
      };

      const mockChat: Chat = {
        id: chatId,
        name: 'Test Chat',
        description: 'Test Description',
        members: [mockUser], // User already in chat
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockChatRepository.findOne.mockResolvedValue(mockChat);
      mockUserRepository.findOne.mockResolvedValue(mockUser);
      mockChatRepository.save.mockResolvedValue(mockChat);

      // Act
      const result = await service.joinChat(chatId, userId);

      // Assert
      expect(mockChat.members).toHaveLength(1);
      // Should NOT call save since user is already a member
      expect(mockChatRepository.save).not.toHaveBeenCalled();
      expect(result.members).toHaveLength(1);
    });
  });

  describe('leaveChat', () => {
    it('should remove user from chat when user is a member', async () => {
      // Arrange
      const chatId = 'test-chat-id';
      const userId = 1;
      
      const mockUser1: User = {
        id: 1,
        email: 'user1@test.com',
        name: 'User 1',
        isOnline: false,
        chats: [],
      };

      const mockUser2: User = {
        id: 2,
        email: 'user2@test.com',
        name: 'User 2',
        isOnline: false,
        chats: [],
      };

      const mockChat: Chat = {
        id: chatId,
        name: 'Test Chat',
        description: 'Test Description',
        members: [mockUser1, mockUser2], // Both users in chat
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockChatRepository.findOne.mockResolvedValue(mockChat);
      mockChatRepository.save.mockResolvedValue({
        ...mockChat,
        members: [mockUser2], // Only user2 remains
      });

      // Act
      const result = await service.leaveChat(chatId, userId);

      // Assert
      expect(mockChatRepository.findOne).toHaveBeenCalledWith({
        where: { id: chatId },
        relations: ['members'],
      });
      
      // Check that the user was removed from the chat
      expect(mockChat.members).toHaveLength(1);
      expect(mockChat.members).not.toContain(mockUser1);
      expect(mockChat.members).toContain(mockUser2);
      expect(mockChatRepository.save).toHaveBeenCalledWith(mockChat);
    });

    it('should handle case when user is not in chat', async () => {
      // Arrange
      const chatId = 'test-chat-id';
      const userId = 999; // User not in chat
      
      const mockUser1: User = {
        id: 1,
        email: 'user1@test.com',
        name: 'User 1',
        isOnline: false,
        chats: [],
      };

      const mockChat: Chat = {
        id: chatId,
        name: 'Test Chat',
        description: 'Test Description',
        members: [mockUser1], // Only user1 in chat
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockChatRepository.findOne.mockResolvedValue(mockChat);
      mockChatRepository.save.mockResolvedValue(mockChat);

      // Act
      const result = await service.leaveChat(chatId, userId);

      // Assert
      expect(mockChat.members).toHaveLength(1); // No change in member count
      expect(mockChat.members).toContain(mockUser1);
      expect(mockChatRepository.save).toHaveBeenCalledWith(mockChat);
    });

    it('should throw error when chat not found', async () => {
      // Arrange
      const chatId = 'non-existent-chat';
      const userId = 1;

      mockChatRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.leaveChat(chatId, userId)).rejects.toThrow('Chat not found');
      expect(mockChatRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('Integration test: Join then Leave', () => {
    it('should correctly join and then leave a chat', async () => {
      // Arrange
      const chatId = 'test-chat-id';
      const userId = 1;
      
      const mockUser: User = {
        id: 1,
        email: 'test@test.com',
        name: 'Test User',
        isOnline: false,
        chats: [],
      };

      const mockChat: Chat = {
        id: chatId,
        name: 'Test Chat',
        description: 'Test Description',
        members: [],
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Setup mocks for join
      mockChatRepository.findOne.mockResolvedValueOnce(mockChat);
      mockUserRepository.findOne.mockResolvedValueOnce(mockUser);
      mockChatRepository.save.mockResolvedValueOnce({
        ...mockChat,
        members: [mockUser],
      });

      // Act - Join Chat
      const joinResult = await service.joinChat(chatId, userId);
      
      // Assert - User joined
      expect(joinResult.members).toContain(mockUser);
      expect(joinResult.members).toHaveLength(1);

      // Setup mocks for leave (chat now has the user)
      const chatWithUser = { ...mockChat, members: [mockUser] };
      mockChatRepository.findOne.mockResolvedValueOnce(chatWithUser);
      mockChatRepository.save.mockResolvedValueOnce({
        ...chatWithUser,
        members: [],
      });

      // Act - Leave Chat
      const leaveResult = await service.leaveChat(chatId, userId);
      
      // Assert - User left
      expect(chatWithUser.members).toHaveLength(0);
      expect(chatWithUser.members).not.toContain(mockUser);
    });
  });

  describe('findAllChats', () => {
    it('should return all chats', async () => {
      // Arrange
      const mockChats: Chat[] = [
        {
          id: 'chat1',
          name: 'Chat 1',
          description: 'First chat',
          members: [],
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: 'chat2',
          name: 'Chat 2',
          description: 'Second chat',
          members: [],
          messages: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockChatRepository.find.mockResolvedValue(mockChats);

      // Act
      const result = await service.findAllChats();

      // Assert
      expect(mockChatRepository.find).toHaveBeenCalledWith({
        relations: ['messages', 'members'],
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(mockChats);
      expect(result).toHaveLength(2);
    });
  });

  describe('findChatById', () => {
    it('should return chat by id', async () => {
      // Arrange
      const chatId = 'test-chat-id';
      const mockChat: Chat = {
        id: chatId,
        name: 'Test Chat',
        description: 'Test Description',
        members: [],
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockChatRepository.findOne.mockResolvedValue(mockChat);

      // Act
      const result = await service.findChatById(chatId);

      // Assert
      expect(mockChatRepository.findOne).toHaveBeenCalledWith({
        where: { id: chatId },
        relations: ['messages', 'members'],
      });
      expect(result).toEqual(mockChat);
    });

    it('should return null when chat not found', async () => {
      // Arrange
      const chatId = 'non-existent-chat';
      mockChatRepository.findOne.mockResolvedValue(null);

      // Act
      const result = await service.findChatById(chatId);

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('createChat', () => {
    it('should create a new chat with name and description', async () => {
      // Arrange
      const name = 'New Chat';
      const description = 'Chat description';
      const mockChat: Chat = {
        id: 'new-chat-id',
        name,
        description,
        members: [],
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockChatRepository.create.mockReturnValue(mockChat);
      mockChatRepository.save.mockResolvedValue(mockChat);

      // Act
      const result = await service.createChat(name, description);

      // Assert
      expect(mockChatRepository.create).toHaveBeenCalledWith({
        name,
        description,
      });
      expect(mockChatRepository.save).toHaveBeenCalledWith(mockChat);
      expect(result).toEqual(mockChat);
    });

    it('should create a new chat with name only', async () => {
      // Arrange
      const name = 'New Chat';
      const mockChat: Chat = {
        id: 'new-chat-id',
        name,
        description: null as any,
        members: [],
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockChatRepository.create.mockReturnValue(mockChat);
      mockChatRepository.save.mockResolvedValue(mockChat);

      // Act
      const result = await service.createChat(name);

      // Assert
      expect(mockChatRepository.create).toHaveBeenCalledWith({
        name,
        description: undefined,
      });
      expect(result).toEqual(mockChat);
    });
  });

  describe('findMessagesByChat', () => {
    it('should return messages for a chat', async () => {
      // Arrange
      const chatId = 'test-chat-id';
      const mockMessages: Message[] = [
        {
          id: 'msg1',
          content: 'Hello',
          senderName: 'User 1',
          senderEmail: 'user1@test.com',
          timestamp: new Date(),
          isRead: false,
          chat: { id: chatId } as Chat,
        },
        {
          id: 'msg2',
          content: 'Hi there',
          senderName: 'User 2',
          senderEmail: 'user2@test.com',
          timestamp: new Date(),
          isRead: true,
          chat: { id: chatId } as Chat,
        },
      ];

      mockMessageRepository.find.mockResolvedValue(mockMessages);

      // Act
      const result = await service.findMessagesByChat(chatId);

      // Assert
      expect(mockMessageRepository.find).toHaveBeenCalledWith({
        where: { chat: { id: chatId } },
        relations: ['chat'],
        order: { timestamp: 'ASC' },
      });
      expect(result).toEqual(mockMessages);
      expect(result).toHaveLength(2);
    });
  });

  describe('createMessage', () => {
    it('should create a new message', async () => {
      // Arrange
      const chatId = 'test-chat-id';
      const content = 'Hello world!';
      const senderName = 'John Doe';
      const senderEmail = 'john@test.com';

      const mockChat: Chat = {
        id: chatId,
        name: 'Test Chat',
        description: 'Test Description',
        members: [],
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockMessage: Message = {
        id: 'new-message-id',
        content,
        senderName,
        senderEmail,
        timestamp: new Date(),
        isRead: false,
        chat: mockChat,
      };

      mockMessageRepository.create.mockReturnValue(mockMessage);
      mockMessageRepository.save.mockResolvedValue(mockMessage);
      mockMessageRepository.findOne.mockResolvedValue(mockMessage);

      // Act
      const result = await service.createMessage(chatId, content, senderName, senderEmail);

      // Assert
      expect(mockMessageRepository.create).toHaveBeenCalledWith({
        content,
        senderName,
        senderEmail,
        chat: { id: chatId },
      });
      expect(mockMessageRepository.save).toHaveBeenCalledWith(mockMessage);
      expect(mockMessageRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockMessage.id },
        relations: ['chat'],
      });
      expect(result).toEqual(mockMessage);
    });

    it('should create a new message without validating chat exists', async () => {
      // Arrange
      const chatId = 'any-chat-id'; // Current implementation doesn't validate
      const content = 'Hello world!';
      const senderName = 'John Doe';
      const senderEmail = 'john@test.com';

      const mockMessage: Message = {
        id: 'new-message-id',
        content,
        senderName,
        senderEmail,
        timestamp: new Date(),
        isRead: false,
        chat: { id: chatId } as Chat,
      };

      mockMessageRepository.create.mockReturnValue(mockMessage);
      mockMessageRepository.save.mockResolvedValue(mockMessage);
      mockMessageRepository.findOne.mockResolvedValue(mockMessage);

      // Act
      const result = await service.createMessage(chatId, content, senderName, senderEmail);

      // Assert
      expect(mockMessageRepository.create).toHaveBeenCalledWith({
        content,
        senderName,
        senderEmail,
        chat: { id: chatId },
      });
      expect(mockMessageRepository.save).toHaveBeenCalledWith(mockMessage);
      expect(mockMessageRepository.findOne).toHaveBeenCalledWith({
        where: { id: mockMessage.id },
        relations: ['chat'],
      });
      expect(result).toEqual(mockMessage);
    });
  });

  describe('Error handling tests', () => {
    it('should throw error when joining non-existent chat', async () => {
      // Arrange
      const chatId = 'non-existent-chat';
      const userId = 1;

      mockChatRepository.findOne.mockResolvedValue(null);
      mockUserRepository.findOne.mockResolvedValue({
        id: 1,
        email: 'test@test.com',
        name: 'Test User',
        isOnline: false,
        chats: [],
      });

      // Act & Assert
      await expect(service.joinChat(chatId, userId)).rejects.toThrow('Chat or user not found');
    });

    it('should throw error when joining with non-existent user', async () => {
      // Arrange
      const chatId = 'test-chat-id';
      const userId = 999;

      mockChatRepository.findOne.mockResolvedValue({
        id: chatId,
        name: 'Test Chat',
        description: 'Test Description',
        members: [],
        messages: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      mockUserRepository.findOne.mockResolvedValue(null);

      // Act & Assert
      await expect(service.joinChat(chatId, userId)).rejects.toThrow('Chat or user not found');
    });
  });
});