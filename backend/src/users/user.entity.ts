import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
import { ObjectType, Field, ID } from '@nestjs/graphql';
import { Chat } from '../chats/chat.entity';
import { ManyToMany } from 'typeorm';

@Entity()
@ObjectType()
export class User {
  @PrimaryGeneratedColumn()
  @Field(() => ID)
  id: number;

  @Column({ unique: true })
  @Field()
  email: string;

  @Column()
  @Field()
  name: string;

  @Column()
  @Field()
  isOnline: boolean;

  @Field(() => [Chat], { nullable: true })
  @ManyToMany(() => Chat, chat => chat.members)
  chats: Chat[];
}

@ObjectType()
export class UserStatusChanged {
  @Field(() => ID)
  userId: number;

  @Field()
  isOnline: boolean;

  @Field()
  timestamp: string;
}
