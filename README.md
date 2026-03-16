# Smart Sales Co-Pilot

A Vanilla JS web application that allows you to paste customer emails, analyze them using Google Gemini AI, and automatically save the generated Sentiment and Draft Reply to a Supabase database.

## Architecture & API Structure

This application uses a Serverless backend architecture to ensure API keys are kept secure and are never exposed to the client browser.

1. **Frontend (`index.html`, `app.js`)**: A lightweight UI with zero dependencies. When you click "Analyze", it makes a simple `POST` request to our backend `/api/analyze` endpoint.
2. **Backend (`api/analyze.js`)**: A Vercel Serverless Function (Node.js). It accepts the email text and securely orchestrates:
   - Calling the **Google Gemini API** (`gemini-2.5-flash` model) to extract the sentiment and draft a 3-sentence reply.
   - Calling the **Supabase REST API** to insert the original email, sentiment, and draft reply into the `analyzed_emails` table.

## Cost Estimation per Analysis

This architecture was designed to be extremely lightweight and cost-effective. Below is the breakdown of the external APIs used and their expected costs:

### 1. Google Gemini API (`gemini-2.5-flash`)
The primary cost driver is the AI analysis. The `gemini-2.5-flash` model is highly optimized for speed and cost.
* **Input Tokens (Prompt + Email Text):** Approx. $0.075 per 1 Million tokens.
* **Output Tokens (Sentiment + 3-Sentence Reply):** Approx. $0.30 per 1 Million tokens.
* **Per Analysis Estimate:** Assuming an average customer email is 300 words (~400 tokens) and the output is 50 tokens, **a single analysis costs approximately $0.000045.**
* *In other words, you can run roughly 22,000 email analyses for just $1.00 USD.*

### 2. Supabase (Database)
We are using the Supabase REST API for data insertion.
* **Cost:** Free up to 500MB of database space and 2GB of bandwidth per month on the Hobby tier. 
* Text emails take up extremely little space (a few kilobytes per row). You can store hundreds of thousands of analyzed emails before needing to upgrade from the free tier.

### 3. Vercel (Hosting & Serverless Functions)
* **Cost:** Free on the Hobby tier.
* You get 100,000 Serverless Function executions per month for free. This means you can hit the "Analyze Email" button up to 100,000 times a month at zero hosting cost.

## Local Development vs Deployment

### Running Locally
You can open `index.html` directly in your browser. However, because the frontend expects the Vercel `/api/analyze` endpoint to exist, **the Analyze button will fail locally if you do not run the Vercel CLI development server.**

To run the full stack locally:
1. Install the Vercel CLI: `npm i -g vercel`
2. Run `vercel dev` in the root folder.
3. Open the `localhost` URL provided by Vercel.

### Deployment
This project is pre-configured to be deployed natively on [Vercel](https://vercel.com).
1. Connect this GitHub repository to a new Vercel Project.
2. Under Settings > Environment Variables, add the following keys:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `GEMINI_API_KEY`
3. Hit Deploy.
