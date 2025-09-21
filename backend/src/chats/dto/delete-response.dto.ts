import { ObjectType, Field, Int } from '@nestjs/graphql';

@ObjectType()
export class DeleteResponse {
  @Field()
  message: string;

  @Field(() => Int, { nullable: true })
  deletedChats?: number;
}