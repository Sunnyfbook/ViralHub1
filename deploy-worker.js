#!/usr/bin/env node

/**
 * Deployment script for Cloudflare Worker
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Deploying Cloudflare Worker...');

try {
  // Check if wrangler is installed
  try {
    execSync('npx wrangler --version', { stdio: 'pipe' });
  } catch (error) {
    console.log('📦 Installing Wrangler CLI...');
    execSync('npm install -g wrangler', { stdio: 'inherit' });
  }

  // Check if user is logged in
  try {
    execSync('npx wrangler whoami', { stdio: 'pipe' });
  } catch (error) {
    console.log('🔐 Please log in to Cloudflare:');
    execSync('npx wrangler login', { stdio: 'inherit' });
  }

  // Deploy the worker
  console.log('📤 Deploying worker...');
  execSync('npx wrangler deploy --config wrangler-worker.toml', { stdio: 'inherit' });

  console.log('✅ Worker deployed successfully!');
  console.log('🔗 Your worker should now be available at: https://viralhub-proxy.your-subdomain.workers.dev');

} catch (error) {
  console.error('❌ Deployment failed:', error.message);
  process.exit(1);
}
