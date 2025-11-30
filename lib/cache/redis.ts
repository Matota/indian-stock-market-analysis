import { createClient } from 'redis';

const globalForRedis = globalThis as unknown as {
    redis: ReturnType<typeof createClient> | undefined;
};

const redis =
    globalForRedis.redis ??
    createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
    });

if (process.env.NODE_ENV !== 'production') globalForRedis.redis = redis;

// Connect to Redis
if (!redis.isOpen) {
    redis.connect().catch(console.error);
}

// Cache utility functions
export const cache = {
    /**
     * Get value from cache
     */
    async get<T>(key: string): Promise<T | null> {
        try {
            const value = await redis.get(key);
            return value ? JSON.parse(value) : null;
        } catch (error) {
            console.error('Redis GET error:', error);
            return null;
        }
    },

    /**
     * Set value in cache with optional TTL (in seconds)
     */
    async set(key: string, value: any, ttl?: number): Promise<boolean> {
        try {
            const serialized = JSON.stringify(value);
            if (ttl) {
                await redis.setEx(key, ttl, serialized);
            } else {
                await redis.set(key, serialized);
            }
            return true;
        } catch (error) {
            console.error('Redis SET error:', error);
            return false;
        }
    },

    /**
     * Delete key from cache
     */
    async del(key: string): Promise<boolean> {
        try {
            await redis.del(key);
            return true;
        } catch (error) {
            console.error('Redis DEL error:', error);
            return false;
        }
    },

    /**
     * Check if key exists
     */
    async exists(key: string): Promise<boolean> {
        try {
            const result = await redis.exists(key);
            return result === 1;
        } catch (error) {
            console.error('Redis EXISTS error:', error);
            return false;
        }
    },

    /**
     * Set expiry on existing key
     */
    async expire(key: string, ttl: number): Promise<boolean> {
        try {
            await redis.expire(key, ttl);
            return true;
        } catch (error) {
            console.error('Redis EXPIRE error:', error);
            return false;
        }
    },

    /**
     * Get multiple keys matching pattern
     */
    async keys(pattern: string): Promise<string[]> {
        try {
            return await redis.keys(pattern);
        } catch (error) {
            console.error('Redis KEYS error:', error);
            return [];
        }
    },

    /**
     * Clear all keys matching pattern
     */
    async clearPattern(pattern: string): Promise<number> {
        try {
            const keys = await redis.keys(pattern);
            if (keys.length > 0) {
                return await redis.del(keys);
            }
            return 0;
        } catch (error) {
            console.error('Redis CLEAR PATTERN error:', error);
            return 0;
        }
    },
};

export default redis;
