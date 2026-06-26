import "dotenv/config";
import { type User } from "./store.js";
declare global {
    namespace Express {
        interface Request {
            user: User;
        }
    }
}
