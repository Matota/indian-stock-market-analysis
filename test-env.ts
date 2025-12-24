/**
 * Debug environment variables
 */
console.log('Environment variables check:');
console.log('DATABASE_URL exists:', !!process.env.DATABASE_URL);
console.log('REDIS_URL exists:', !!process.env.REDIS_URL);
console.log('ALPHA_VANTAGE_API_KEY:', process.env.ALPHA_VANTAGE_API_KEY || 'NOT FOUND');
console.log('NSE_API_BASE_URL:', process.env.NSE_API_BASE_URL || 'NOT FOUND');
console.log('\nAll env vars:', Object.keys(process.env).filter(k => k.includes('ALPHA') || k.includes('DATABASE') || k.includes('REDIS')));
