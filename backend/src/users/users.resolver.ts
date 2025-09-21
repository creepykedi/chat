import { Resolver, Query, Mutation, Args, ID, Subscription, ResolveField, Parent } from '@nestjs/graphql';
import { UsersService } from './users.service';
import { OnlineStatusService } from './online-status.service';
import { User, UserStatusChanged } from './user.entity';
import { CreateUserInput } from './dto/create-user.input';
import { Inject } from '@nestjs/common';
import { RedisPubSub } from 'graphql-redis-subscriptions';

@Resolver(() => User)
export class UsersResolver {
  constructor(
    private readonly usersService: UsersService,
    private readonly onlineStatusService: OnlineStatusService,
    @Inject('PUB_SUB') private pubSub: RedisPubSub,
  ) {}

  @ResolveField()
  async isOnline(@Parent() user: User): Promise<boolean> {
    return this.onlineStatusService.isUserOnline(user.id);
  }

  @Query(() => [User])
  users() {
    const instanceId = process.env.INSTANCE_ID || 'backend-unknown';
    console.log(`[${instanceId}] Users query request received`);
    return this.usersService.findAllUsers();
  }

  @Query(() => User, { nullable: true })
  user(@Args('id', { type: () => ID }) id: number) {
    return this.usersService.findUserById(id);
  }

  @Query(() => User, { nullable: true })
  userByEmail(@Args('email') email: string) {
    return this.usersService.findUserByEmail(email);
  }

  @Mutation(() => User)
  createUser(@Args('input') input: CreateUserInput) {
    return this.usersService.createUser(input);
  }

  @Mutation(() => User, { nullable: true })
  updateUserStatus(
    @Args('id', { type: () => ID }) id: number,
    @Args('isOnline') isOnline: boolean,
  ) {
    return this.usersService.updateUserStatus(id, isOnline);
  }

  @Mutation(() => User, { nullable: true })
  login(@Args('email') email: string) {
    return this.usersService.login(email);
  }

  @Mutation(() => Boolean)
  async heartbeat(@Args('userId', { type: () => ID }) userId: number) {
    return this.onlineStatusService.heartbeat(userId);
  }

  @Subscription(() => UserStatusChanged)
  userStatusChanged() {
    return this.pubSub.asyncIterator('userStatusChanged');
  }

  @Mutation(() => Boolean)
  deleteUser(@Args('id', { type: () => ID }) id: number) {
    return this.usersService.deleteUser(id);
  }
}
