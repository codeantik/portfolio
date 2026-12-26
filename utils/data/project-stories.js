// The long version of each project, shown at /projects/<slug>. `kind` finishes the page title in search results. Every fact here comes from that project's own code and docs.
export const projectStories = {
  nimecue: {
    kind: "AI anime recommender",
    summary: "An anime recommender that searches more than 2,500 titles by meaning, re-ranks them with an LLM and gives a reason for every pick.",
    purpose: "Choosing what to watch takes longer than it should. NimeCue lets you describe a mood, a length or a few titles you like, and returns up to ten ranked picks from its catalog. Connect AniList and your watch history shapes the results.",
    steps: [
      ["Understand the request", "FastAPI parses genres, length, era and exclusions out of plain words, then turns the request into an embedding."],
      ["Search by meaning", "The query vector is combined with your favourite titles and AniList taste, then searched against an in-memory FAISS index."],
      ["Filter and re-rank", "Filters and exclusions remove what does not fit, repeated franchise entries are limited, and up to 50 candidates go to the model to be put in order."],
      ["Explain the picks", "The model only returns catalog IDs. The cards and their reasons are built from catalog data."],
    ],
    decisions: [
      ["The model ranks, the catalog speaks", "Because the model returns IDs and never writes the cards, it cannot invent a title or its details."],
      ["It degrades instead of failing", "If ranking hits a recoverable provider error, similarity order supplies the picks."],
      ["The catalog looks after itself", "A weekly GitHub Action refreshes the metadata, reuses unchanged embeddings and publishes a new index. Retrieval quality is tested weekly in CI."],
    ],
  },
  nocap: {
    kind: "AI fact-checker with cited sources",
    summary: "A fact-checker that ranks sources by credibility, argues against its own verdicts and validates every citation before showing a result.",
    purpose: "A confident answer without evidence is no help when you want to know if something is true. NoCap takes a claim, an article, a link or an image and returns a verdict with sources you can open and read yourself.",
    steps: [
      ["Read the input", "Text, web pages and images are turned into one common format. Images go through text recognition first."],
      ["Find the claims", "The LangGraph pipeline extracts each claim, classifies it and scores how complex it is."],
      ["Gather evidence", "It searches the web, scores sources for credibility, and extracts exact excerpts. When the evidence is thin, it widens the search."],
      ["Argue the verdict", "A second pass challenges the first verdict, and a final adjudication settles the ones that need it."],
      ["Check the citations", "Every quote is checked again before the verdict is shown."],
    ],
    decisions: [
      ["Quotes must match word for word", "An excerpt that does not appear in its source is rejected, both when it is collected and again before the verdict."],
      ["Allowed to say it does not know", "If the evidence cannot settle a claim, the verdict is Unverifiable, however confident the model sounds."],
      ["Fetched pages are not trusted", "Page text is marked as data in every prompt, and page fetches block private network addresses at each redirect."],
      ["Effort follows difficulty", "Simple claims use a fast model tier and complex ones a stronger tier. The verdict itself never uses the fast one."],
    ],
  },
  "ai-research-copilot": {
    kind: "company research agent",
    summary: "A multi-step LangGraph workflow that researches a company for a specific goal and writes a briefing with its sources cited.",
    purpose: "Researching a company as a partner is different from researching it as an acquisition. You give the copilot a company, its website and your goal in your own words, and the goal shapes every step of the research.",
    steps: [
      ["Plan", "The planner turns your objective into search queries."],
      ["Research", "The researcher reads the company's website and searches the web."],
      ["Analyse", "The analyst organises the findings around your objective."],
      ["Check", "A quality check looks for gaps. If it finds any, the researcher goes back with that feedback, up to a set limit."],
      ["Report", "You get a cited briefing, can ask follow-up questions in chat, and can export it, share it or compare it with others."],
    ],
    decisions: [
      ["The objective is an instruction", "It goes word for word into every prompt, so a partnership report and an acquisition report are different documents."],
      ["Revisions have a limit", "Two rounds by default. Unlimited loops risk runaway cost, and none would waste the quality check."],
      ["Failures heal quietly", "Searches and page reads retry with growing pauses, then fall back instead of stopping the whole run."],
      ["Progress you can watch", "The workflow streams each stage to the browser as it runs."],
    ],
  },
  tabletalk: {
    kind: "chat with your CSV files",
    summary: "Chat with your CSV files: questions become validated SQL, and answers come back as text, charts or tables.",
    purpose: "Questions about data often span several files. Upload related CSVs, ask in plain English, and TableTalk works out the query. Ask a follow-up such as \"now just the top 3\" and it builds on the previous answer.",
    steps: [
      ["Load the files", "Each session gets its own in-memory DuckDB database, with a summary of tables, columns and the keys that join them."],
      ["Write the query", "The model receives that summary, your question and the recent turns, and returns SQL with an intent."],
      ["Validate it", "sqlglot parses the SQL. Only read queries on known tables pass, and every query gets a row limit."],
      ["Shape the answer", "The backend picks text, a chart or a table from the shape of the result, and the caption is written from the actual rows."],
    ],
    decisions: [
      ["The model never runs code", "It only produces SQL, which is checked before the database sees it."],
      ["Code picks the chart", "The choice follows fixed rules based on the result, so the same data is always shown the same way."],
      ["Your data is not quietly changed", "Outliers are counted and reported, never removed. A column only becomes a number or a date when at least 95% of its values parse."],
    ],
  },
  "ai-social-content-agent": {
    kind: "posts from a brief",
    summary: "An agent that turns a short brief or a voice note into a finished social post, with a caption and an image.",
    purpose: "Nonprofits have plenty to say and little time to write it. The agent asks a question if the brief is unclear, looks up current context, and drafts a post for LinkedIn, Facebook or Instagram.",
    steps: [
      ["Take the brief", "Type it or say it. Voice notes are transcribed, and the assistant asks a clarifying question when it needs one."],
      ["Gather context", "It searches the web and reads the organisation's own page to match its tone and mission."],
      ["Write the post", "LangGraph passes the brief and the context to the model that writes the caption."],
      ["Prepare the image", "Upload your own or have one generated. Either way it is resized for social media."],
      ["Edit and publish", "Change the draft yourself or ask for edits in chat, then publish it to a connected page."],
    ],
    decisions: [
      ["Ask before writing", "One clarifying question costs less than generating the wrong post."],
      ["Your image comes first", "An uploaded picture always wins over a generated one."],
      ["The right model for each job", "A small model handles the conversation and image prompts. The larger one is used only for the writing."],
    ],
  },
  "challenge-rewards-engine": {
    kind: "event-driven rewards",
    summary: "An event-driven engine that tracks challenge progress and grants each reward exactly once, on PostgreSQL and a durable worker.",
    purpose: "Rewards have to be exact: a missed one annoys people, and a double one costs money. This engine sits behind a community forum, listens for events such as a new comment, and keeps progress, streaks and rewards correct even when events repeat.",
    steps: [
      ["Accept the event", "The API stores the event and a job in the same transaction, then replies straight away."],
      ["Pick up the job", "A separate worker claims waiting jobs from PostgreSQL, so work survives a restart."],
      ["Apply the rules", "Each active challenge is evaluated by its own strategy, such as a count or a daily streak."],
      ["Grant the reward", "Progress and the reward are written together, in one transaction."],
    ],
    decisions: [
      ["Protected twice against repeats", "A repeated event gets its original response back, and a unique key stops a reward from being granted twice."],
      ["The queue is just PostgreSQL", "Row locking lets workers share jobs safely without another service to run."],
      ["New rules are small", "Adding a challenge type takes one strategy class and one line to register it."],
      ["Tested against a real database", "63 tests cover replays, streak rules, worker retries and rewards granted exactly once."],
    ],
  },
};
