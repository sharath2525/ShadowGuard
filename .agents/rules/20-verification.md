# Verification & Evidence Standard

## Rule 3: Mandatory Evidence Files
No claim in `docs/STATUS.md` may transition to `VERIFIED` without an associated machine-readable evidence file stored in `evidence/`.

Every evidence JSON file MUST adhere to the following schema:
```json
{
  "command": "string - command line or script name executed",
  "timestamp": "ISO 8601 UTC timestamp",
  "baseBlockNumber": 57043397,
  "rawOutput": {}
}
```

## Rule 4: Immediate Failure Halting
If a query, RPC call, or verification script reverts or fails:
1. Halt execution of that check immediately.
2. Record status as `FAILED` in `docs/STATUS.md`.
3. Log the exact raw error message in the evidence file or audit note.
4. Do NOT attempt speculative alternative function signatures without official documentation citation.
