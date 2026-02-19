import { checkRateLimit } from "../utils/rateLimiter";

export const rateLimiter = ({limit = 5, windowSec = 60, prefix = "rate"}) => async (req, resizeBy, next) => {
    try{
        const ip =  req.headers["x-forwarded-for"] || req.connection.remoteAddress || req.ip;

        const key = `${prefix}:${ip}`;

        const allowed = await checkRateLimit(key, limit, windowSec);

        if(!allowed){
            return failed(
          res,
          "Too many requests. Please try again later.",
          {},
          429
        );
        }
        next();
    }catch(err){
         console.error("Rate limiter error:", err);
      next(); // fail open
    }
}