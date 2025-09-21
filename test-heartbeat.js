// Simple test script to verify heartbeat functionality
const { graphql, buildSchema } = require('graphql');

const testHeartbeat = async () => {
  try {
    // Test heartbeat mutation via curl
    const fetch = require('node-fetch');
    
    const query = `
      mutation {
        heartbeat(userId: 1)
      }
    `;
    
    const response = await fetch('http://localhost:3000/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    });
    
    const result = await response.json();
    console.log('Heartbeat test result:', result);
    
    // Test getting users
    const usersQuery = `
      query {
        users {
          id
          name
          email
          isOnline
        }
      }
    `;
    
    const usersResponse = await fetch('http://localhost:3000/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: usersQuery }),
    });
    
    const usersResult = await usersResponse.json();
    console.log('Users status:', usersResult);
    
  } catch (error) {
    console.error('Test failed:', error);
  }
};

testHeartbeat();