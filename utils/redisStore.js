import { redisClient } from "../config/redis.js";

// Store temporary data with expiry
export const setTempData = async (key, value, ttlSeconds) => {
    await redisClient.set(key, JSON.stringify(value), "EX", ttlSeconds)
};

// Get temporary data
export const getTempData = async (key) => {
    const data = await redisClient.get(key);
    return data ? JSON.parse(data) : null;
};

// Delete temporary data
export const delTempData = async (key) => {
    await redisClient.del(key);
};

// Check if key exists
export const keyExist = async (key) => {
    return await redisClient.exists(key);
}