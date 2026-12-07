# Job Hunt Workflow

## Table of Contents

- [Diagram](#diagram)
- [Stages](#stages)

## Diagram

```mermaid
flowchart TD
    subgraph ApplicationProcess[Application process]
        direction LR
        Source[Source opportunity postings] --> Review[Filter / review postings]
        Review --> Build[Build catered applications for posting]
        Build --> Apply[Apply to the posting]
        Apply --> KeepUp[Keep up with applications]
    end

    ApplicationProcess --> InterviewProcess

    subgraph InterviewProcess[Interview process]
        direction LR
        Prepare[Prepare for interview] --> Interview[Interview processes]
        Interview --> Negotiations[Negotiations]
        Negotiations --> Accept([Accept offer])
    end
```

## Stages

| Stage | Goal | Job Hunt feature | URL |
| --- | --- | --- | --- |
| Source opportunity postings | Find postings on job boards and collect the ones worth a closer look. | Job postings: the "Scan job postings" bookmarklet captures a LinkedIn search; "Save job posting" captures one page. | `/job-postings` |
| Filter / review postings | Score each posting against your skills and summarize it, so the best fits come first. | Job postings scores each posting against the Skills table; Skills shows owned skills and gaps; Suggest skills grows the vocabulary. | `/job-postings`, `/skills` |
| Build catered applications for posting | Tailor a resume and cover letter to each posting you chose. | Create application on a posting starts a run using Career experience and Resume; Applications holds the brief, resume and cover letter, with edit and history. | `/job-postings`, `/career-experience`, `/resume` |
| Apply to the posting | Submit each application and record that you did. | Applications: Open posting and Mark as applied. | `/applications` |
| Keep up with applications | Track replies and move each application through interview, offer or rejection. | Applications statuses (Applied, Interviewing, Offer, Rejected); Tasks for follow-ups. | `/applications`, `/tasks` |
| Prepare for interview | Research the company and role and rehearse for the interview. | Notes notepad; the application's brief, resume and cover letter. | `/notes` |
| Interview processes | Work through each interview round. | Interviewing status; Tasks and Notes. | `/tasks`, `/notes` |
| Negotiations | Settle the terms of the offer. | Offer status; Notes. | `/notes` |
| Accept offer | Accept the offer. |  |  |
