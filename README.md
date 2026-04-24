# BFHL — SRM Full Stack Engineering Challenge

Hierarchical Node Processor — REST API + Frontend

## 🚀 Quick Start

```bash
npm install
npm start
```

Server runs at `http://localhost:3000`

## API

### `POST /bfhl`

**Request:**
```json
{
  "data": ["A->B", "A->C", "B->D", "C->E", "E->F", "X->Y", "Y->Z", "Z->X"]
}
```

**Response:** Returns `user_id`, `email_id`, `college_roll_number`, `hierarchies`, `invalid_entries`, `duplicate_edges`, and `summary`.

### `GET /bfhl`
Health check — returns `{ "operation_code": 1 }`

## Features

- **O(V+E) graph processing** with Union-Find for connected components
- **DFS cycle detection** with 3-color marking
- **Multi-parent resolution** (first parent wins)
- **Duplicate edge deduplication**
- **Input validation** via regex
- **Nested tree construction** with depth calculation
- **Premium dark-themed frontend** with glassmorphism UI

## Tech Stack

- **Backend:** Node.js + Express
- **Frontend:** Vanilla HTML/CSS/JS
- **Styling:** Custom CSS with Inter + JetBrains Mono fonts
