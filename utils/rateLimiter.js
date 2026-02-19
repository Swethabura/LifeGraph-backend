import { redisClient } from "../config/redis"

export const checkRateLimit = async (keyExist, limit, windowSec) => {
    const current = await redisClient.incr(key);

    if(current === 1) {
        await redisClient.expire(key, windowSec);
    }

    if(current > limit){
        return false;
    };

    return true;
}