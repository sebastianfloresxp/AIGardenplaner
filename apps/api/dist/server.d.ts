import "dotenv/config";
import { type PlanTier } from "@gardenplanner/shared";
interface User {
    id: string;
    email: string;
    name: string;
    passwordHash: string;
    tier: PlanTier;
    createdAt: string;
}
declare global {
    namespace Express {
        interface Request {
            user: User;
        }
    }
}
export {};
