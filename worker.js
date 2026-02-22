// MOG-X — X tweet reader via oEmbed API
// No API key needed, reads any public tweet

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

async function fetchTweet(url) {
  const oembed = `https://publish.twitter.com/oembed?url=${encodeURIComponent(url)}&omit_script=true`;
  const res = await fetch(oembed);
  if (!res.ok) throw new Error(`oEmbed failed: ${res.status}`);
  const data = await res.json();
  
  // Extract text from blockquote HTML
  const textMatch = data.html.match(/<p[^>]*>([\s\S]*?)<\/p>/);
  let text = textMatch ? textMatch[1] : '';
  // Strip HTML tags
  text = text.replace(/<[^>]+>/g, '').replace(/&#\d+;/g, c => String.fromCharCode(parseInt(c.match(/\d+/)[0]))).trim();
  
  return {
    author: data.author_name,
    handle: data.author_url?.split('/').pop(),
    text,
    url: data.url,
    date: data.html.match(/February \d+, \d+|January \d+, \d+|March \d+, \d+|(\d{4}-\d{2}-\d{2})/)?.[0] || null,
    raw_html: data.html,
  };
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS });

    const url = new URL(request.url);
    
    // GET /tweet?url=https://x.com/...
    if (url.pathname === '/tweet') {
      const tweetUrl = url.searchParams.get('url');
      if (!tweetUrl) {
        return new Response(JSON.stringify({ error: 'Missing ?url= param' }), {
          status: 400, headers: { 'Content-Type': 'application/json', ...CORS }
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

    // GET / — health check + docs
    return new Response(JSON.stringify({
      name: 'MOG-X',
      status: 'live',
      endpoints: {
        '/tweet?url=TWEET_URL': 'Fetch any public tweet by URL',
      }
    }, null, 2), {
      headers: { 'Content-Type': 'application/json', ...CORS }
    });
  }
};
