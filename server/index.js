const express = require("express");
const cors = require("cors");
const path = require("path");
const { processData } = require("./processor");

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS for all origins (evaluator calls from different origin)
app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, "..", "frontend")));

// POST /bfhl - Main API endpoint
app.post("/bfhl", (req, res) => {
  try {
    const { data } = req.body;

    if (!data || !Array.isArray(data)) {
      return res.status(400).json({
        error: "Invalid request. 'data' must be an array of strings.",
      });
    }

    const result = processData(data);
    return res.json(result);
  } catch (err) {
    console.error("Error processing request:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
});

// GET /bfhl - Health check
app.get("/bfhl", (req, res) => {
  res.json({ operation_code: 1 });
});

// Catch-all: serve frontend
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "frontend", "index.html"));
});

app.listen(PORT, () => {
  console.log(`BFHL Server running on http://localhost:${PORT}`);
});
