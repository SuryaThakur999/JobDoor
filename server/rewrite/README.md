# Cover-letter writer

Small serverless function that writes one cover letter per job from the job ad
and the candidate's own CV text. The model key is a deployment environment
variable (`GEMINI_API_KEY`); it is never in this repository and never reaches
the browser. Rate limits: 8 requests per visitor per hour, 400 per day.

Deploy: `vercel deploy --prod` from this directory, then set the environment
variable in the project. The site's Content Security Policy must allow the
deployment's origin under `connect-src`.

Nothing is logged or stored: the request carries the ad text and the CV text,
the answer is returned, and both are discarded.
