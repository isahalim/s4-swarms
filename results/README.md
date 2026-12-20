# Results

The site reads two files from this folder. **Only write numbers and videos that come from real experiment runs.** Leave a list empty until its runs finish; the matching section on the site then says it is waiting for results.

## `results.json`

```json
{
  "updated": "2027-01-08",            // date the numbers were exported
  "run": "commit or W&B run id",       // where the numbers came from
  "main": [                            // section 05: one row per trained team (condition x seed)
    { "condition": "both", "seed": 0,
      "success": 0.0,                  // share of held-out test jobs fully done (0 to 1)
      "tokens": 0,                     // words (tokens) written per job, whole team
      "messages": 0, "looks": 0,       // per job
      "tool_loads": 0,                 // heavy tool loads per job
      "reread_ratio": 0,               // frames decoded / unique frames
      "wait_s": 0 }                    // critical-path time per job, seconds
  ],
  "scaling": [                         // section 06: trained at 4, tested at other sizes
    { "condition": "tell", "seed": 0, "agents": 8, "success": 0.0 }
  ],
  "pareto": [                          // section 07: one point per trained team or budget setting
    { "condition": "both", "label": "lambda 0.1", "success": 0.0, "cost": 0.0 }
  ]
}
```

(The comments above are for reading only; real JSON has no comments.)

`condition` is one of: `none` (no talking, no looking), `tell` (talking only), `look` (looking only), `both`, `solo` (one model alone). Any field can be left out; the table shows a dash.

## `videos.json`

```json
{
  "rows": [
    { "instruction": "Remove the microphone at 0:12 and make the ending look like a painting.",
      "kind": "Remove + restyle",
      "portrait": false,
      "clips": [
        { "who": "original", "src": "results/videos/job1_original.mp4" },
        { "who": "solo",     "src": "results/videos/job1_solo.mp4", "scores": { "IF": 3, "RQ": 4, "EE": 3 } },
        { "who": "tell",     "src": "results/videos/job1_tell.mp4" },
        { "who": "both",     "src": "results/videos/job1_both.mp4" }
      ] }
  ]
}
```

Put the MP4 files in `results/videos/`. Keep each one short (a few seconds, H.264, under about 3 MB) so the page loads fast. `scores` are optional VEFX-Reward scores (IF, RQ, EE).
