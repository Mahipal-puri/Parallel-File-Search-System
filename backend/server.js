import express from "express";
import cors from "cors";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const workspaceRoot = path.resolve(__dirname, "..");
const exePath = "C:\\msys64\\tmp\\dfs_demo\\parallel_search.exe";
const dataPath = path.join(workspaceRoot, "data");

const app = express();
app.use(cors());
app.use(express.json());

function parseSearchOutput(rawOutput) {
  const lines = rawOutput.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const matches = [];
  const report = {
    totalFilesScanned: 0,
    filesWithMatches: 0,
    totalMatches: 0,
    openMpThreadsUsed: 0
  };

  for (const line of lines) {
    const m = line.match(/^(.*) line (\d+)$/);
    if (m) {
      matches.push({ file: m[1], line: Number(m[2]) });
      continue;
    }

    const totalFiles = line.match(/^Total files scanned:\s*(\d+)$/i);
    if (totalFiles) {
      report.totalFilesScanned = Number(totalFiles[1]);
      continue;
    }

    const filesWith = line.match(/^Files with matches\s*:\s*(\d+)$/i);
    if (filesWith) {
      report.filesWithMatches = Number(filesWith[1]);
      continue;
    }

    const totalMatch = line.match(/^Total matches\s*:\s*(\d+)$/i);
    if (totalMatch) {
      report.totalMatches = Number(totalMatch[1]);
      continue;
    }

    const threadLine = line.match(/^OpenMP threads used:\s*(\d+)$/i);
    if (threadLine) {
      report.openMpThreadsUsed = Number(threadLine[1]);
    }
  }

  return { matches, report, rawOutput };
}

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    executableExists: fs.existsSync(exePath),
    dataFolderExists: fs.existsSync(dataPath)
  });
});

app.post("/api/search", (req, res) => {
  const keyword = String(req.body?.keyword ?? "").trim();
  const threads = Number(req.body?.threads ?? 4);

  if (!keyword) {
    return res.status(400).json({ error: "Keyword is required." });
  }

  if (!Number.isInteger(threads) || threads <= 0) {
    return res.status(400).json({ error: "Threads must be a positive integer." });
  }

  if (!fs.existsSync(exePath)) {
    return res.status(500).json({
      error: "parallel_search.exe not found. Build C project first using gcc -fopenmp."
    });
  }

  const args = [dataPath, keyword, String(threads)];
  const child = spawn(exePath, args, { cwd: workspaceRoot });

  let stdout = "";
  let stderr = "";

  child.stdout.on("data", (chunk) => {
    stdout += chunk.toString();
  });

  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  child.on("error", (error) => {
    res.status(500).json({ error: `Failed to execute search: ${error.message}` });
  });

  child.on("close", (code) => {
    if (code !== 0) {
      return res.status(500).json({
        error: "Search executable returned non-zero exit code.",
        exitCode: code,
        stderr,
        stdout
      });
    }

    const parsed = parseSearchOutput(stdout);
    return res.json({
      keyword,
      threadsRequested: threads,
      ...parsed,
      stderr
    });
  });
});

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Backend API running on http://localhost:${PORT}`);
});
