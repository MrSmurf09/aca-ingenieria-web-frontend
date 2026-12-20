// Libraries
// Config
import { API_URL, WEB_URL } from './support/config';

const isUp = async (url: string): Promise<boolean> => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    return response.ok;
  } catch {
    return false;
  }
};

// The suite starts nothing: it checks the stack and says exactly what is missing and how to start it.
export default async function globalSetup(): Promise<void> {
  const missing: string[] = [];
  if (!(await isUp(`${API_URL}/ready`))) {
    missing.push(
      `- Backend: ${API_URL}/ready does not answer 200. Start it with \`make dev\` in base-nestjs-ts.`
    );
  }
  if (!(await isUp(WEB_URL))) {
    missing.push(
      `- Frontend: ${WEB_URL} does not answer. Start it with \`make dev\` in base-react-ts-vite.`
    );
  }
  if (missing.length > 0) {
    throw new Error(`The E2E stack is not running:\n${missing.join('\n')}`);
  }
}
