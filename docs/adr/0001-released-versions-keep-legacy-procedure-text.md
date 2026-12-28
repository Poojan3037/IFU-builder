# Released Versions keep their legacy procedure text and layout

Procedures moved from rich text to structured Steps, but a PDF is regenerated from stored content on every export, so converting everything would silently alter IFUs that manufacturers have already released. We convert only drafts and keep rendering legacy rich text for Released Versions, which means supporting both formats indefinitely.

## Considered Options

- **Convert everything**: one format and less code, but it changes regulated documents without their author's review.
- **Serve only the stored PDF for Released Versions**: no legacy renderer, but it removes the ability to re-export with a different language, cover page or symbol glossary.

## Consequences

- The legacy rich-text path for procedure fields looks unused in new documents but must not be removed while any Released Version relies on it.
- Starting a new version of, or duplicating, a legacy Released Version produces a draft, and that draft is converted.
