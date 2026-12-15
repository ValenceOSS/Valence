import { z } from 'zod';

const AskedPlatformSchema = z.enum(['mac', 'windows', 'linux', 'iphone', 'android']);

export { AskedPlatformSchema };
