# Publishing guide

## From source to published record

1. **Add the source** to the evidence library. Prefer primary sources: company policies, laws, regulator documents, studies.
2. **Open it yourself** and enter the verification date. The date means a person read it that day.
3. **Write the record.** Say what the source says and where it stops. Quote exactly, and tick “exact quotation” only for exact words.
4. **Submit for review.** The page lists anything still missing.
5. **An editor approves,** one record at a time, and confirms having opened every source. Publish the sources first: a brand or article cannot go live while a source it cites is unpublished. There is no bulk approval. Until then, nobody outside the team can see it.

## Classifications

| Label | Needs |
|---|---|
| Verified cruelty-free | A current certification, its directory link and the date it was checked |
| Company claims cruelty-free | The company's own statement, with its source |
| Unverified | A justification that says what was looked for |
| Allows regulatory exceptions | The policy that states the exception |
| Confirmed animal testing | A documented finding, and a published official record or company disclosure |
| Under investigation | A linked investigation |

Missing information is never evidence of testing. Changing a published classification adds an entry to the corrections page.

## Working with companies

Use public organizational channels, never a person's private details. Give at least 30 days to reply. Record each message, inbound and outbound, under its investigation, and mark a reply “substantive” only if it answers your questions. Send the finding to the company before publishing a critical one.

## Publishing correspondence and documents

Text: open the message, choose “Prepare or manage the public version”, redact, save, read it again, approve. Documents: upload under “Files and redaction”, cover private details, save, approve, then attach the public copy to a source. Remove names, addresses, job titles that identify someone, case numbers and signatures.

## Research packs

`./hf import <file>` adds records in bulk to the review queue. It cannot publish, and it never changes existing records. The JSON uses the field names in `src/lib/admin/resources.ts`, with web address names for links between records. Keep packs in `private-data/`, which Git ignores.

## Putting it on the public website

Approving a record makes it ready. It reaches visitors with the next release: `./hf site build`, `preview`, then `release`. See [CLOUDFLARE-PAGES.md](CLOUDFLARE-PAGES.md).

## Mistakes

After any withdrawal or correction, release again and run `./hf site purge`, which removes older copies.

Correct the record, then add a correction that says what was wrong. For serious errors, tick “Retracted” on the article and add a retraction. Do not quietly delete.
