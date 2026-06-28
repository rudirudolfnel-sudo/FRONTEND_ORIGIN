const request = require('supertest');
const express = require('express');

// Mock the server for testing
const app = express();
app.use(express.json());

// Mock endpoints
app.get('/api/files', (req, res) => {
  res.json([
    { name: 'test.js', path: '/workspace/test.js', type: 'file' },
  ]);
});

app.post('/api/chat', (req, res) => {
  res.json({ message: 'Response' });
});

app.post('/api/git/status', (req, res) => {
  res.json({ branch: 'main', status: [] });
});

describe('API Integration Tests', () => {
  describe('GET /api/files', () => {
    it('should return list of files', async () => {
      const response = await request(app)
        .get('/api/files')
        .expect('Content-Type', /json/)
        .expect(200);
      
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body[0]).toHaveProperty('name');
      expect(response.body[0]).toHaveProperty('path');
    });
  });

  describe('POST /api/chat', () => {
    it('should accept chat request and return response', async () => {
      const response = await request(app)
        .post('/api/chat')
        .send({
          model: 'gpt-4',
          messages: [{ role: 'user', content: 'Hello' }],
        })
        .expect('Content-Type', /json/)
        .expect(200);
      
      expect(response.body).toHaveProperty('message');
    });

    it('should return 400 for invalid request', async () => {
      await request(app)
        .post('/api/chat')
        .send({})
        .expect(400);
    });
  });

  describe('POST /api/git/status', () => {
    it('should return git status', async () => {
      const response = await request(app)
        .post('/api/git/status')
        .send({ path: '/workspace' })
        .expect('Content-Type', /json/)
        .expect(200);
      
      expect(response.body).toHaveProperty('branch');
      expect(response.body).toHaveProperty('status');
    });
  });
});
