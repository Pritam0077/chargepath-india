import { liveResponse } from '../worker/feed.mjs';

// Vercel serves the frontend from public/ and discovers this route separately.
export async function GET() {
  return liveResponse();
}
