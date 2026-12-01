// QA branch only: the Vercel project root is client.
import('./build-mp-qa.mjs').catch(e=>{console.error(e.message);process.exitCode=1})
