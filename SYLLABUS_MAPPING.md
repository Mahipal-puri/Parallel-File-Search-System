# Syllabus Mapping - 6CS4-24: Distributed Algo (Hadoop) Lab

## Project Alignment

This project directly addresses **Item 3** of the coursework:

> **Understanding of Working of NFS/DFS (includes exercises Configuration of NFS)**
> - Hours: 2
> - Focus: Distributed File System concepts and parallel file access

## How This Project Demonstrates Item 3

### Concept: Distributed File System (DFS) / Network File System (NFS)

**DFS/NFS Core Features Simulated:**

1. **File System Distribution**
   - Multiple files stored in a shared folder (`data/` directory)
   - Acts like a distributed file namespace

2. **Parallel Worker Nodes**
   - OpenMP threads represent DFS worker nodes
   - Each thread independently searches assigned files
   - Mimics how DFS splits work across cluster nodes

3. **Data Access & Search**
   - Each worker reads files in parallel (no locking/synchronization required)
   - Simulates distributed data locality and parallel reads

4. **Result Aggregation**
   - Final Report combines results from all workers
   - Matches are sorted and merged by source file
   - Simulates DFS result collection phase

### Architecture Mapping

```
Real DFS/NFS               →    Our Simulation
─────────────────────────────────────────────────
Master Node                →    Node.js API Server
Worker/Data Nodes          →    OpenMP Threads
Distributed Files          →    data/ folder
Parallel Job Execution     →    Thread-parallel search
Result Aggregation         →    Final Report merge
User Interface             →    React Frontend (Visualization)
```

## Technologies Used

| Component | Purpose | Syllabus Alignment |
|-----------|---------|-------------------|
| **C + OpenMP** | Parallel search engine | Core DFS parallelization |
| **Node.js API** | Orchestrator (like NameNode) | DFS management layer |
| **React Frontend** | Visualization & UI | Showcase capabilities |

## Skills Demonstrated

- ✓ Understanding distributed file access patterns
- ✓ Parallel processing across workers (OpenMP threads)
- ✓ Result aggregation from distributed workers
- ✓ Performance metrics (thread count, file scan count, match count)
- ✓ Full-stack implementation (C backend + Node API + React UI)

## Project Scope

**IN SCOPE (Item 3):**
- Parallel file search using DFS concepts
- Multi-threaded worker simulation
- Result aggregation

**OUT OF SCOPE (Not covered):**
- Item 1: FTP Client implementation
- Item 2: Name Server / Name Node / Data Node specifics
- Item 4-5: Map-Reduce or Spark
- Item 6: Word count using Map-Reduce
- Item 7: Real-world Hadoop cluster deployment

---

**Status:** Demonstrates Item 3 of the syllabus with full-stack visualization layer
