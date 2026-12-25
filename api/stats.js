// Only unauthenticated, publicly visible metadata may reach the site.
export default async function handler(_request, response) {
  response.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
  try {
    const upstream = await fetch('https://api.github.com/repos/clankclankclankclank/react-juice', {
      headers: { 'User-Agent': 'React-Juice' },
      signal: AbortSignal.timeout(3500)
    });
    if (upstream.ok) {
      const repo = await upstream.json();
      if (!repo.private && repo.visibility === 'public' && Number.isInteger(repo.stargazers_count)) {
        return response.json({ stars: repo.stargazers_count, url: repo.html_url });
      }
    }
    if (upstream.status === 404) return response.json({ private: true });
  } catch {
    /* An unavailable count should never block navigation. */
  }
  return response.json({});
}
