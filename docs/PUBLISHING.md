# Publishing guide

## From source to published record

1. **Add the source** to the evidence library. Prefer primary sources: company policies, laws, regulator documents, studies.
2. **Open it yourself** and enter the verification date. The date means a person read it that day.
3. **Write the record.** Say what the source says and where it stops. Quote exactly, and tick “exact quotation” only for exact words.
4. **Submit for review.** The page lists anything still missing.
5. **An editor approves,** one record at a time, and confirms having opened every source. Publish the sources first: a brand or article cannot go live while a source it cites is unpublished. The one exception is described under [Records checked with AI](#records-checked-with-ai). Until then, nobody outside the team can see it.

## Classifications

| Label | Needs |
|---|---|
| Independently certified cruelty-free | A current certification, its directory link and the date it was checked |
| Company-reported cruelty-free | The company's own statement, with its source |
| Insufficient evidence | A justification that says what was looked for |
| Allows regulatory exceptions | The policy that states the exception |
| Conflicting evidence | Two published sources that contradict each other, and a justification that says what each one states |
| Documented animal testing | A documented finding, a dated official record or company disclosure, and a reply from the company or 30 days since you asked |
| Under investigation | A linked investigation |

Missing information is never evidence of testing, and neither is a missing certification. Changing a published classification adds an entry to the corrections page.

## What each state means

- **Draft** and **Unreviewed research** are visible only in the admin area.
- **Published** means that a named person approved it. It reaches the public site with the next release.
- **Fictional demo** records can never be published on a production system.

## Appeals

Appeals arrive at the corrections mailbox. Aim to acknowledge within 7 days and decide within 30. Open every source again. If another reviewer is available, they decide. Withdraw the record if its claim cannot be supported meanwhile. Record the outcome under Corrections, and add the company's statement if it sends one.

## Working with companies

Use public organizational channels, never a person's private details. Give at least 30 days to reply. Record each message, inbound and outbound, under its investigation, and mark a reply “substantive” only if it answers your questions. Send the finding to the company before publishing a critical one.

## Publishing correspondence and documents

Text: open the message, choose “Prepare or manage the public version”, redact, save, read it again, approve. Documents: upload under “Files and redaction”, cover private details, save, approve, then attach the public copy to a source. Remove names, addresses, job titles that identify someone, case numbers and signatures.

## Research packs

`./hf import <file>` adds records in bulk to the review queue. It cannot publish, and it leaves existing records alone. `./hf import <file> --refresh` also replaces imported records that are still in review and that nobody has edited; it lists the ones it left alone. The JSON uses the field names in `src/lib/admin/resources.ts`, with web address names for links between records. Keep packs in `private-data/`, which Git ignores.

## Records checked with AI

Everything else needs a person. **Review queue → Check, one at a time** shows a record with its links, any `checkNote` from the pack and the full text it would publish. One button dates the record under your name and approves it. Sources come before the brands that rest on them. Notes are private and never reach the public site.

A pack can mark a contact, resource, petition or state policy with `aiCheckedOn`, the date on which AI compared it with its source. The review queue then offers one button that approves all of them. Every record still has to pass the publication rules, and the approval is logged under the editor's name.

- The public site says “Checked against its source with AI” for these. “Verified” is kept for records that a person dated.
- Editing a record removes the mark, so it then needs a person's date.
- Sources, certification programs, companies, brands and campaigns can never carry the mark.

## Putting it on the public website

Approving a record makes it ready. It reaches visitors with the next release: `./hf site build`, `preview`, then `release`. See [CLOUDFLARE-PAGES.md](CLOUDFLARE-PAGES.md).

## Mistakes

After any withdrawal or correction, release again and run `./hf site purge`, which removes older copies.

Correct the record, then add a correction that says what was wrong. For serious errors, tick “Retracted” on the article and add a retraction. Do not quietly delete.
