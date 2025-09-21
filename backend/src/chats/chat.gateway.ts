import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { ChatsService } from './chats.service';
import { CreateMessageInput } from './dto/create-message.input';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(private readonly chatsService: ChatsService) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_chat')
  async handleJoinChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chatId: string; userId: number },
  ) {
    try {
      const chat = await this.chatsService.joinChat(data.chatId, data.userId);
      client.join(data.chatId);
      client.emit('joined_chat', { success: true, chat });
      client.to(data.chatId).emit('user_joined', { userId: data.userId });
    } catch (error) {
      client.emit('join_error', { message: error.message });
    }
  }

  @SubscribeMessage('leave_chat')
  async handleLeaveChat(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { chatId: string; userId: number },
  ) {
    try {
      const chat = await this.chatsService.leaveChat(data.chatId, data.userId);
      client.leave(data.chatId);
      client.emit('left_chat', { success: true, chat });
      client.to(data.chatId).emit('user_left', { userId: data.userId });
    } catch (error) {
      client.emit('leave_error', { message: error.message });
    }
  }

  @SubscribeMessage('send_message')
  async handleMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: CreateMessageInput,
  ) {
    try {
      const message = await this.chatsService.createMessage(
        data.chatId,
        data.content,
        data.senderName,
        data.senderEmail,
      );
      
      // Broadcast message to all clients in the chat room
      client.to(data.chatId).emit('new_message', message);
      client.emit('message_sent', { success: true, message });
    } catch (error) {
      client.emit('message_error', { message: error.message });
    }
  }
}
