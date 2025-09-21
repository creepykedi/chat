// chats/dto/create-chat.input.ts
import { InputType, Field } from '@nestjs/graphql';
import { IsString, MaxLength } from 'class-validator';

@InputType()
export class CreateChatInput {
  @Field()
  @IsString()
  @MaxLength(50)
  name: string;
}
