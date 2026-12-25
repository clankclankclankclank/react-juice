// Stars on GitHub, for the button in the header.
export default async function handler(_request, response) {
  let stars;
  try {
    const answer = await fetch('https://api.github.com/repos/clankclankclankclank/react-juice', { headers: { 'User-Agent': 'React-Juice' }, signal: AbortSignal.timeout(3500) });
    const repo = answer.ok ? await answer.json() : {};
    if (repo.visibility === 'public' && Number.isInteger(repo.stargazers_count)) stars = repo.stargazers_count;
  } catch {
    // A missing number should never hold up the page.
  }
  response.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return response.json({ stars });
}
