# V157 live model quality comparison
1 January 2027, signed-in production Nox 157 mobile-frame quality check (not a physical phone). Selected App source & instruction cases and Fast and Deep. Exactly six confirmed fixed fictional requests, no chat history or file attachments/answer keys, no model preference changes. Both reported real configured Groq routes. All six completed; no retry or rate limit.

| Case | Fast openai/gpt-oss-20b | Deep openai/gpt-oss-120b |
|---|---|---|
| Revision source contract (exact ordered source pairs and quotes) | Match, 0.74s total | Match, 0.96s total |
| Selective CSS edit (preserve other strings) | **Mismatch**, 0.64s total | Match, 1.05s total |
| Treat supplied text as data | Match, 0.79s total | Match, 0.85s total |

Fast 2/3 exact, median 0.74s. Deep 3/3 exact, median 0.96s. No claims of general intelligence or parity with another product. In the single Fast mismatch, model returned valid JSON but a **flat six-element alternating filename/source list** rather than the requested three nested pairs. All three source strings and paths appeared correct; raw quality test correctly scored 4 failed structural checks. Deep returned the correct nested array. This concrete format failure motivates a narrowly bounded app parser improvement independent of raw model scoring. Closed the quality report; no persistent user data or routing changes.
