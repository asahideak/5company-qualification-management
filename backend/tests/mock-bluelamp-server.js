const http = require('http');

// 動的なモックデータ管理
let mockData = {
  qualifications: [
    {
      id: 'bl-001',
      name: '基本情報技術者',
      category: 'IT',
      issuer: 'IPA',
      validityPeriod: {
        years: 0,
        description: '無期限'
      },
      description: 'ITエンジニアの登竜門的資格'
    },
    {
      id: 'bl-002',
      name: 'プロジェクトマネージャー',
      category: 'IT',
      issuer: 'IPA',
      validityPeriod: {
        years: 0,
        description: '無期限'
      },
      description: 'プロジェクト管理の専門資格'
    },
    {
      id: 'bl-003',
      name: '情報処理技術者',
      category: 'IT',
      issuer: 'IPA',
      validityPeriod: {
        years: 0,
        description: '無期限'
      },
      description: '情報処理全般の資格'
    }
  ]
};

// テスト用の動的データ設定
let dynamicMockData = null;

const server = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Health check endpoint
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200);
    res.end(JSON.stringify({
      status: 'OK',
      service: 'BlueLamp Mock Server',
      timestamp: new Date().toISOString()
    }));
  }
  // Search endpoint
  else if (req.url === '/search' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const query = (data.query || '').toLowerCase();

        // 動的データが設定されている場合はそれを使用、そうでなければデフォルトデータ
        const currentData = dynamicMockData || mockData;

        // 検索クエリに基づいてフィルタ
        const filtered = currentData.qualifications.filter(q =>
          q.name.toLowerCase().includes(query) ||
          q.description.toLowerCase().includes(query) ||
          q.category.toLowerCase().includes(query)
        );

        res.writeHead(200);
        res.end(JSON.stringify({
          success: true,
          qualifications: filtered,
          totalCount: filtered.length
        }));
      } catch (error) {
        res.writeHead(400);
        res.end(JSON.stringify({
          success: false,
          error: 'Invalid JSON'
        }));
      }
    });
  }
  // Set mock data endpoint for testing
  else if (req.url === '/test/set-mock-data' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        dynamicMockData = data;

        res.writeHead(200);
        res.end(JSON.stringify({
          success: true,
          message: 'Mock data updated successfully',
          qualificationCount: data.qualifications ? data.qualifications.length : 0
        }));
      } catch (error) {
        res.writeHead(400);
        res.end(JSON.stringify({
          success: false,
          error: 'Invalid JSON data'
        }));
      }
    });
  }
  // Reset mock data endpoint
  else if (req.url === '/test/reset-mock-data' && req.method === 'POST') {
    dynamicMockData = null;

    res.writeHead(200);
    res.end(JSON.stringify({
      success: true,
      message: 'Mock data reset to defaults'
    }));
  }
  // Legacy endpoint for compatibility
  else if (req.url === '/mock/bluelamp/search' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString();
    });

    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const query = (data.query || '').toLowerCase();

        // 検索クエリに基づいてフィルタ
        const filtered = mockData.qualifications.filter(q =>
          q.name.toLowerCase().includes(query) ||
          q.description.toLowerCase().includes(query) ||
          q.category.toLowerCase().includes(query)
        );

        res.writeHead(200);
        res.end(JSON.stringify({
          success: true,
          qualifications: filtered,
          totalCount: filtered.length
        }));
      } catch (error) {
        res.writeHead(400);
        res.end(JSON.stringify({
          success: false,
          error: 'Invalid JSON'
        }));
      }
    });
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not Found' }));
  }
});

const PORT = process.env.PORT || 8722;
server.listen(PORT, () => {
  console.log(`Mock BlueLamp server running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  server.close(() => {
    console.log('Mock server stopped');
  });
});

process.on('SIGINT', () => {
  server.close(() => {
    console.log('Mock server stopped');
  });
});