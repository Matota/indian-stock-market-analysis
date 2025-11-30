#!/usr/bin/env node

/**
 * Database Initialization Script
 * 
 * Usage:
 *   npm run init-db              # Quick init (10 stocks, 1 year data)
 *   npm run init-db:full         # Full init (all stocks, 2 years data)
 *   npm run init-db:stocks       # Sync stocks only (no historical data)
 */

import { dataSyncService } from '../services/data-sync-service';

const args = process.argv.slice(2);
const mode = args[0] || 'quick';

async function main() {
    try {
        console.log('Starting database initialization...\n');

        switch (mode) {
            case 'full':
                await dataSyncService.fullInit();
                break;

            case 'stocks':
                await dataSyncService.syncStocksOnly();
                break;

            case 'quick':
            default:
                const limit = args[1] ? parseInt(args[1]) : 10;
                await dataSyncService.quickInit(limit);
                break;
        }

        console.log('\n✓ Database initialization completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('\n✗ Database initialization failed:', error);
        process.exit(1);
    }
}

main();
