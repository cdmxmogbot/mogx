async function fetchTweet(url) {
  const oembed = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&omit_script=true`;
  const res = await fetch(oembed);
  if (!res.ok) throw new Error(`oEmbed failed: ${res.status}`);
  const data = await res.json();
  const textMatch = data.html.match(/<p[^>]*>([\s\S]*?)<\/p>/);
  let text = textMatch ? textMatch[1] : '';
  text = text.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).trim();
  return {
    author: data.author_name,
    handle: data.author_url?.split('/').pop(),
    text,
    url: data.url,
    raw_html: data.html,
  };
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };

export async function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });
  const url = new URL(request.url);
  const tweetUrl = url.searchParams.get('url');

  if (!tweetUrl) {
    return new Response(JSON.stringify({ name: 'MOG-X', status: 'live', usage: '/tweet?url=TWEET_URL or /?url=TWEET_URL' }, null, 2), {
      headers: { 'Content-Type': 'application/json', ...CORS }
    });
  }

  try {
    const tweet = await fetchTweet(tweetUrl);
    return new Response(JSON.stringify(tweet, null, 2), {
      headers: { 'Content-Type': 'application/json', ...CORS }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500, headers: { 'Content-Type': 'application/json', ...CORS }
    });
  }
}
