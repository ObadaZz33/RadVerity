import assets from 'virtual:radverity-assets';
import { runMarketReview } from './market-review.js';
import { createWorker } from './router.js';
import { runDetailedReport } from './report.js';

export default createWorker({ assets, runReview: runMarketReview, runReport: runDetailedReport });
