# Instagram Proxy Server

A simple Node.js backend that fetches public Instagram posts and returns them as JSON. No login required—works with public profiles only.

## Features

- Fetch posts from any public Instagram profile
- Returns post data: image, caption, likes, comments, timestamp, post URL
- Batch fetch from multiple users at once
- CORS enabled for use from web frontends
- No authentication needed

## Setup

### Local Development

1. **Clone the repo**
```bash
git clone https://github.com/your-username/instagram-proxy-server.git
cd instagram-proxy-server
```

2. **Install dependencies**
```bash
npm install
```

3. **Run the server**
```bash
npm start
```

Server will run on `http://localhost:3000`

## API Endpoints

### Get posts from a single user
```
GET /api/posts/:username?limit=10
```

**Example:**
```
GET /api/posts/nash_tobias?limit=5
```

**Response:**
```json
{
  "username": "nash_tobias",
  "count": 5,
  "posts": [
    {
      "id": "...",
      "postId": "ABC123",
      "caption": "Post caption here",
      "imageUrl": "https://...",
      "timestamp": "2026-06-19T12:00:00.000Z",
      "likes": 1234,
      "comments": 56,
      "postUrl": "https://www.instagram.com/p/ABC123/",
      "isVideo": false
    }
  ]
}
```

### Batch fetch from multiple users
```
POST /api/posts
```

**Request body:**
```json
{
  "usernames": ["nash_tobias", "susiedent", "the.language.nerds"],
  "limit": 3
}
```

**Response:**
```json
{
  "count": 9,
  "posts": [
    {
      "username": "nash_tobias",
      "postUrl": "https://www.instagram.com/p/...",
      ...
    }
  ],
  "summary": [
    {
      "username": "nash_tobias",
      "count": 3,
      "error": null
    }
  ]
}
```

## Deploy to Railway

1. **Create a GitHub repo** with these files
2. Push to GitHub
3. Go to [railway.app](https://railway.app)
4. Click **New Project** → **Deploy from GitHub**
5. Connect your GitHub account and select this repo
6. Railway auto-detects Node.js and deploys
7. Get your live URL (e.g., `https://yourproject.railway.app`)

That's it. No configuration needed.

## Deploy to Render

1. Push code to GitHub
2. Go to [render.com](https://render.com)
3. Click **New** → **Web Service**
4. Connect GitHub repo
5. Set **Build Command:** `npm install`
6. Set **Start Command:** `npm start`
7. Deploy

## Deploy to Google Cloud Run

1. Install Google Cloud SDK
2. Create a project: `gcloud projects create myproject`
3. Deploy: `gcloud run deploy instagram-proxy --source .`
4. Follow prompts

## CORS

Server allows requests from all origins. For production, you can restrict this by modifying:

```javascript
app.use(cors({
  origin: 'https://your-domain.com'
}));
```

## How It Works

- Fetches the public Instagram profile page (no login needed)
- Extracts JSON data embedded in the page
- Parses post information
- Returns as clean JSON

## Limitations

- Only works with **public** Instagram profiles
- Instagram may rate-limit or block aggressive scraping
- If Instagram changes their page structure, parsing may break
- Posts are fetched once per request (no caching)

## Error Handling

If a user is not found or private:
```json
{
  "error": "User {username} not found"
}
```

If Instagram data structure changes:
```json
{
  "error": "Could not parse Instagram data"
}
```

## Example Frontend Usage

```javascript
// Fetch posts from one user
const response = await fetch('https://your-server.railway.app/api/posts/nash_tobias?limit=5');
const data = await response.json();
console.log(data.posts);

// Batch fetch
const batchResponse = await fetch('https://your-server.railway.app/api/posts', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    usernames: ['nash_tobias', 'susiedent'],
    limit: 3
  })
});
const batchData = await batchResponse.json();
console.log(batchData.posts);
```

## License

MIT
