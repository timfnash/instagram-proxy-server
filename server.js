const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Instagram proxy server running' });
});

// Fetch posts from a public Instagram profile
app.get('/api/posts/:username', async (req, res) => {
  const { username } = req.params;
  const limit = parseInt(req.query.limit) || 10;

  try {
    // Fetch the Instagram profile page
    const response = await fetch(`https://www.instagram.com/${username}/`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    });

    if (!response.ok) {
      return res.status(404).json({ error: `User ${username} not found` });
    }

    const html = await response.text();

    // Extract JSON data from the page
    // Instagram embeds data in a script tag with id="__UNIVERSAL_DATA_FOR_REHYDRATION__"
    const jsonMatch = html.match(/<script type="application\/json" id="__UNIVERSAL_DATA_FOR_REHYDRATION__">(.*?)<\/script>/s);
    
    if (!jsonMatch) {
      return res.status(500).json({ error: 'Could not parse Instagram data' });
    }

    const pageData = JSON.parse(jsonMatch[1]);
    
    // Navigate through the nested structure to find posts
    const user = pageData?.props?.pageProps?.initialState?.userOrError;
    
    if (!user || user.__typename === 'GraphQLError') {
      return res.status(404).json({ error: `User ${username} not found` });
    }

    const timeline = user?.timeline?.edges || [];
    
    const posts = timeline.slice(0, limit).map(edge => {
      const node = edge.node;
      return {
        id: node.id,
        postId: node.shortcode,
        caption: node.edge_media_to_caption?.edges?.[0]?.node?.text || '',
        imageUrl: node.display_url,
        timestamp: new Date(node.taken_at_timestamp * 1000).toISOString(),
        likes: node.edge_liked_by?.count || node.edge_media_preview_like?.count || 0,
        comments: node.edge_media_to_comment?.count || 0,
        postUrl: `https://www.instagram.com/p/${node.shortcode}/`,
        isVideo: node.is_video
      };
    });

    res.json({
      username,
      count: posts.length,
      posts
    });

  } catch (error) {
    console.error(`Error fetching ${username}:`, error);
    res.status(500).json({ error: 'Failed to fetch posts', details: error.message });
  }
});

// Batch fetch posts from multiple users
app.post('/api/posts', async (req, res) => {
  const { usernames, limit = 3 } = req.body;

  if (!Array.isArray(usernames) || usernames.length === 0) {
    return res.status(400).json({ error: 'usernames array required' });
  }

  try {
    const results = await Promise.all(
      usernames.map(username =>
        fetch(`http://localhost:${PORT}/api/posts/${username}?limit=${limit}`)
          .then(r => r.json())
          .catch(e => ({ username, error: e.message }))
      )
    );

    // Combine all posts and sort by timestamp
    const allPosts = results
      .filter(r => r.posts)
      .flatMap(r => r.posts.map(p => ({ ...p, username: r.username })))
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({
      count: allPosts.length,
      posts: allPosts,
      summary: results.map(r => ({
        username: r.username,
        count: r.posts?.length || 0,
        error: r.error
      }))
    });

  } catch (error) {
    console.error('Error batch fetching:', error);
    res.status(500).json({ error: 'Failed to batch fetch posts', details: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`GET /api/posts/:username - fetch posts from a user`);
  console.log(`POST /api/posts - batch fetch from multiple users`);
});
