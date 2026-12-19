# Worklin

Worklin is a job marketplace concept connecting job seekers and employers, built with Next.js, TypeScript, and MongoDB Atlas.

## Features
- Job seeker and employer entry points
- Search open roles by keyword and location
- Employer form to publish a job
- MongoDB-backed jobs API (`GET` and `POST /api/jobs`)
- Responsive landing page

## Run locally
1. Install Node.js 18.17+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and set `MONGODB_URI` to your MongoDB Atlas connection string. Set `MONGODB_DB=worklin`.
4. In MongoDB Atlas, allow your deployment IP in Network Access and ensure the database user has read/write access.
5. Run `npm run dev` and open http://localhost:3000.

## Deploy to Vercel
Import this GitHub repository into Vercel. Add `MONGODB_URI` and `MONGODB_DB` under Project Settings → Environment Variables, then redeploy. Keep real credentials out of GitHub; `.env*` files are ignored.

The initial job cards are sample content. Publishing and loading jobs from MongoDB requires a valid `MONGODB_URI`.
