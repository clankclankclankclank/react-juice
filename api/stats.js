// The two numbers on the site: stars on GitHub and visitors in the last seven days. Only totals leave this function.
const DAY = 86_400_000;
const read = async (url, headers) => {
  try {
    const answer = await fetch(url, { headers, signal: AbortSignal.timeout(3500) });
    return answer.ok ? await answer.json() : {};
  } catch {
    // A missing number should never hold up the page.
    return {};
  }
};
async function countStars() {
  const repo = await read('https://api.github.com/repos/clankclankclankclank/react-juice', { 'User-Agent': 'React-Juice' });
  return repo.visibility === 'public' && Number.isInteger(repo.stargazers_count) ? repo.stargazers_count : undefined;
}
/** Needs ANALYTICS_TOKEN, a Vercel token that can only reach this project. Without it the site leaves the number out. */
async function countVisitors() {
  const { ANALYTICS_TOKEN: token, VERCEL_PROJECT_ID: projectId } = process.env;
  if (!token || !projectId) return;
  const range = new URLSearchParams({ projectId, since: new Date(Date.now() - 7 * DAY).toISOString(), until: new Date().toISOString() });
  const { data } = await read(`https://api.vercel.com/v1/query/web-analytics/visits/count?${range}`, { Authorization: `Bearer ${token}` });
  return Number.isInteger(data?.visitors) ? data.visitors : undefined;
}

export default async function handler(_request, response) {
  const [stars, visitors] = await Promise.all([countStars(), countVisitors()]);
  response.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return response.json({ stars, visitors });
}
