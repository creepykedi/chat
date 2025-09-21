import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { RedisPubSub } from 'graphql-redis-subscriptions';
import Redis from 'ioredis';

@Injectable()
export class OnlineStatusService {
  private readonly ONLINE_KEY_PREFIX = 'user:online:';
  private readonly HEARTBEAT_TTL = 45; // seconds - user is considered offline after 45s without heartbeat
  private readonly STATUS_CHANNEL = 'userStatusChanged';

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @Inject('PUB_SUB') private pubSub: RedisPubSub,
    @Inject('REDIS_CLIENT') private redis: Redis,
  ) {}

  /**
   * Update user's online status with heartbeat
   */
  async heartbeat(userId: number): Promise<boolean> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      return false;
    }

    const key = `${this.ONLINE_KEY_PREFIX}${userId}`;
    const timestamp = Date.now().toString();
    
    // Set the key with TTL - user will be considered offline if heartbeat stops
    await this.redis.setex(key, this.HEARTBEAT_TTL, timestamp);
    
    // Check if user was previously offline, then publish status change
    const wasOnline = user.isOnline;
    if (!wasOnline) {
      // Update database
      await this.userRepository.update(userId, { isOnline: true });
      
      // Publish status change
      await this.pubSub.publish(this.STATUS_CHANNEL, {
        userStatusChanged: {
          userId,
          isOnline: true,
          timestamp: new Date().toISOString(),
        },
      });
    }

    return true;
  }

  /**
   * Check if user is currently online
   */
  async isUserOnline(userId: number): Promise<boolean> {
    const key = `${this.ONLINE_KEY_PREFIX}${userId}`;
    const exists = await this.redis.exists(key);
    return exists === 1;
  }

  /**
   * Get all online user IDs
   */
  async getOnlineUserIds(): Promise<number[]> {
    const pattern = `${this.ONLINE_KEY_PREFIX}*`;
    const keys = await this.redis.keys(pattern);
    return keys.map(key => parseInt(key.replace(this.ONLINE_KEY_PREFIX, ''), 10));
  }

  /**
   * Manually set user offline (called on disconnect)
   */
  async setUserOffline(userId: number): Promise<void> {
    const key = `${this.ONLINE_KEY_PREFIX}${userId}`;
    await this.redis.del(key);
    
    // Update database
    await this.userRepository.update(userId, { isOnline: false });
    
    // Publish status change
    await this.pubSub.publish(this.STATUS_CHANNEL, {
      userStatusChanged: {
        userId,
        isOnline: false,
        timestamp: new Date().toISOString(),
      },
    });
  }

  /**
   * Sync database with Redis state (cleanup orphaned records)
   */
  async syncOnlineStatus(): Promise<void> {
    const onlineUserIds = await this.getOnlineUserIds();
    
    // Set all users offline first
    await this.userRepository.update({}, { isOnline: false });
    
    // Set only Redis-confirmed users online
    if (onlineUserIds.length > 0) {
      await this.userRepository
        .createQueryBuilder()
        .update(User)
        .set({ isOnline: true })
        .where('id IN (:...ids)', { ids: onlineUserIds })
        .execute();
    }
  }
}