// chats/dto/create-message.input.ts
import { InputType, Field, ID } from '@nestjs/graphql';
import { IsString, IsUUID } from 'class-validator';

@InputType()
export class CreateMessageInput {
  @Field(() => ID)
  @IsUUID()
  chatId: string;

  @Field()
  @IsString()
  content: string;

  @Field()
  @IsString()
  senderName: string;

  @Field()
  @IsString()
  senderEmail: string;
}
