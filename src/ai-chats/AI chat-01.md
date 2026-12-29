# Prompt Engineering Plan


> Model: auto | Created: 12/29/2026, 5:04:56 PM | Updated: 12/29/2026, 6:32:36 PM

---

## Human (12/29/2026, 5:05:08 PM):

> 📎 Attachment: filings.json (3.1 KB)

Act as a senior Prompt Engineer and improvise the below prompt so that ai will make exactly what we are expecting also i am sharing you a JSON file in which there is some data which can be used to test our system, so give instructions according to what u think of the data too,

## The task: tell a company’s story

Companies file forms every year, and the raw list is hard to read. Build a page that turns one made-up company’s filings into a story a business owner understands in a minute. It should:

- Show what happened to the company, year by year
- Show how revenue and profit changed
- Find the problems hidden in the data, and tell the reader how you handled them
- Make it work as well on a phone as on a laptop

* it should be clear and pleasant to use, the first time, with no instructions
* Layout, typography, spacing and colour all should be justified and user friendly
* Properly handle exceptions for example when the input is empty, wrong, or very long, there can be more exceptions too but first focus on the core work

You have to understand decide tech stack then plan the system design and architecture and then provide me the whole plan and wait for my approval but plan everything module wise and also test every single thing and log every all modules in one single file and in short only do not elaborate unnecessarily ,like what is done in the specific module and then one md file with two sections like one named as ai automated corrections to show if ai find mistake and corrected it and also should write the correction and mistake with reason and if i find mistake then it will add that in seperate md file that dhiraj found this mistake and i(the ai) used the specific solution to correct it with providing reason why that solution was used and why not any other solution if it exists,



also the project should be pushed module wise with proper commits and also before every push it should ask for approval because i can change commits sometimes,



never push sensitive files to github put them in .gitignore, never expose api keys to frontend or in public view, they should be private , also do not push the error logs and module logs to github just a clean readme to explain the problem we solved very clearly readme should be good and professional, also try to make resuable functions,components and all if they exists, do not unnecessary build new each time if something can be reused,



also do not alter the project by removing or adding extra features without asking to me and also do not bypass any error or solve it temporarily just to make the project work. also do not modify the json which is present in the project it is for the testing of our project, and also do not invent mistakes to fill the both md files of me finding mistakes and mistakes found by you, if i or u do not find any mistake we can just let that folders to be empty

---

## ChatGPT (12/29/2026, 5:05:15 PM):

I reviewed your `filings.json` and the original task. Your requirements are good, but the prompt needs a more structured approach so an AI coding agent doesn't start coding prematurely, make assumptions about financial data, silently fix errors, or push incomplete modules.

I would strengthen it around **five areas:**

1. **Data understanding:** The AI must inspect the actual JSON, identify its structure, anomalies and edge cases before designing anything.
2. **Planning and approval:** It must first inspect the existing project, decide the architecture and prepare a module-wise implementation plan. No coding until you approve.
3. **Data integrity:** Original JSON must remain untouched. Suspicious data must be flagged, not silently corrected.
4. **Development accountability:** Every module must be tested, documented and committed separately, with your approval before every push.
5. **Error transparency:** Maintain separate records for AI-discovered issues and issues you identify, including the actual fix and its reasoning.

### Important observations from your JSON

Your sample data is particularly useful because it contains several realistic data-quality challenges:

| Issue | What I found | Expected handling |
|---|---|---|
| Duplicate filing | `S1081` appears twice with different date formats | Detect duplicate; preserve source |
| Date inconsistency | `29/10/2019` vs ISO date | Normalize for processing |
| Revised accounts | FY 2021-22 has original and revised figures | Prefer revised filing, retain audit trail |
| Chronology anomaly | Loan repaid in June 2019, registered in January 2020 | Flag for investigation |
| Missing financial year | No accounts for FY 2020-21 | Show a visible data gap |
| Mixed financial units | Rupees, lakhs and crores | Normalize to a common unit |
| Unusual financial movement | FY 2023-24 revenue is 8.91 lakhs, compared with 638 lakhs in FY 2022-23 | Flag unusual decline; don't assume typo |
| Negative profit | FY 2016-17 and FY 2019-20 | Display losses correctly |

These are observations, not necessarily confirmed mistakes. The system must distinguish between an actual data error, an anomaly, an incomplete record and a legitimate business event.

One particularly important requirement: **AI must never manufacture corrections just to populate its correction logs.** An empty log is perfectly acceptable.

---

## Final improved prompt

I have rewritten this as an instruction set for an AI coding agent (Antigravity, Cursor, Claude Code, Gemini, etc.). It establishes a clear development workflow, approval gates and testing responsibilities.

<WritingBlock id="62841" variant="standard"># Project: Company Filings Storytelling Dashboard

## 1. Your Role

Act as a Senior Software Architect, Full-Stack Developer, UI/UX Designer, Data Engineer and QA Engineer.

Your responsibility is to build a professional, responsive web application that transforms raw company filing records into an easy-to-understand business story.

Think like an experienced product engineer. Prioritize correctness, maintainability, usability, data integrity and transparency over development speed.

Do not start coding immediately. Follow the workflow and approval requirements below strictly.

---

# 2. Project Objective

### The task: Tell a company's story

Companies file forms every year, and their raw filing history is difficult for business owners to understand.

Build an application that converts a company's filings into a meaningful visual narrative that a business owner can understand within one minute.

The application should:

1. Present the company's journey year by year.
2. Show how revenue and profit have changed over time.
3. Highlight important business events, including incorporation, changes in directors, share allotments, loans, repayments and annual returns.
4. Identify problems, inconsistencies, missing information and unusual patterns in the data.
5. Explain what was wrong, how it was handled and why that approach was selected.
6. Work seamlessly on mobile phones, tablets and desktop screens.

### User experience requirements

- The interface must be intuitive without requiring instructions.
- Present the most important business insights immediately.
- Use clear visual hierarchy, appropriate typography, consistent spacing and a professional colour palette.
- Charts must be understandable without technical knowledge.
- Avoid unnecessary animations, excessive cards, visual clutter and decorative elements that do not add value.
- Every design decision should have a usability or information-design justification.
- Prioritize responsive design from the beginning, not as a final adjustment.

---

# 3. Phase 1: Inspect and Understand the Existing Project

Before making any changes:

1. Inspect the complete existing project structure.
2. Understand its current framework, dependencies, architecture and implementation.
3. Identify reusable components, functions, utilities and existing configurations.
4. Locate and inspect the provided JSON testing file.
5. Understand its complete schema, field types, relationships and data patterns.
6. Identify existing errors, limitations and potential architectural problems.
7. Determine whether the existing implementation can be extended or needs restructuring.

Do not assume the project is empty or that an entirely new implementation is necessary.

### Mandatory JSON analysis

The provided JSON file is test data, not production data.

Use it to understand and evaluate the system before deciding the architecture.

Pay particular attention to:

- Duplicate filing IDs and duplicate records.
- Inconsistent date formats.
- Original and revised financial statements.
- Missing financial years.
- Different financial units (rupees, lakhs and crores).
- Negative profits and losses.
- Unusual revenue or profit movements.
- Chronological inconsistencies between business events.
- Missing, null or unexpected fields.
- Relationships between different filing types.

These are examples, not an exhaustive list. Identify other relevant cases as well.

**Important data integrity rules:**

- Never modify, overwrite, rename or delete the original JSON testing file.
- Never silently discard records.
- Never assume an unusual value is incorrect just because it looks suspicious.
- Distinguish confirmed duplicates, potential duplicates, anomalies, missing data and legitimate business events.
- Preserve original values and maintain traceability whenever data is normalized or corrected.
- Any corrections must happen in the application's processing layer, never in the original JSON.
- If the available data cannot establish the correct value, flag it instead of inventing one.

---

# 4. Phase 2: Technology Selection and System Architecture

After inspecting the project and JSON, independently evaluate and decide the most appropriate technology stack.

Consider:

- Frontend framework.
- Backend architecture, if required.
- Data processing and normalization.
- Database requirements, if any.
- Charting and visualization library.
- UI component library, if useful.
- Validation and error-handling approach.
- Testing framework.
- Deployment architecture.

Do not introduce unnecessary technologies or dependencies.

Prefer a simple, scalable architecture over an unnecessarily complicated one.

### System design

Prepare a complete but concise system design covering:

1. Overall architecture.
2. Data ingestion and validation.
3. Data normalization and processing.
4. Duplicate and anomaly detection.
5. Financial calculations and aggregation.
6. Business-event extraction.
7. Insight generation.
8. Frontend presentation.
9. Error and exception handling.
10. Testing strategy.

Explain how data moves through the application, from the original JSON to the final business dashboard.

Clearly distinguish deterministic data-processing rules from any AI-generated interpretations. Never allow AI-generated conclusions to replace verified financial calculations.

---

# 5. Phase 3: Module-wise Development Plan

Divide the complete project into logical, independently testable modules.

For every module, specify:

- Module name.
- Its responsibility.
- What will be implemented.
- Dependencies on other modules.
- Components/functions that can be reused.
- How the module will be tested.
- Expected completion criteria.

Possible modules include:

1. Project foundation and architecture.
2. JSON ingestion and schema validation.
3. Data cleaning and normalization.
4. Duplicate and revised filing management.
5. Financial calculations and aggregation.
6. Business timeline and event extraction.
7. Anomaly detection and data-quality reporting.
8. Business insights and narrative generation.
9. Dashboard UI and financial visualizations.
10. Responsive design.
11. Exception handling and empty states.
12. Integration testing and final quality assurance.

You may modify, combine or divide these modules according to your architectural analysis.

Do not introduce unnecessary modules just to increase the development count.

### Approval Gate 1: Architecture and Planning

Once the inspection and planning are complete, present:

- Your understanding of the project.
- Findings from the JSON analysis.
- Recommended technology stack and justification.
- System architecture.
- Module-wise implementation plan.
- Proposed UI/UX direction.
- Testing strategy.
- Potential risks and unresolved decisions.

Keep the report concise but technically complete.

**STOP HERE. Do not write code, modify files, install dependencies or begin implementation until I explicitly approve the plan.**

Wait for my feedback. If I request changes, revise the plan and seek approval again.

---

# 6. Phase 4: Module-wise Implementation

After receiving approval, implement the project one module at a time.

For each module, follow this exact process:

1. Review the approved module requirements.
2. Inspect existing code and identify reusable functionality.
3. Implement the module.
4. Test its individual functionality.
5. Test relevant edge cases.
6. Check integration with previously completed modules.
7. Fix any errors properly.
8. Review code quality and remove unnecessary duplication.
9. Update the internal module log.
10. Present a concise completion report.

Do not mark a module complete just because its interface renders or its code executes without crashing.

A module is complete only when its expected functionality has been implemented and its relevant tests pass.

### Reusability requirements

- Reuse existing components, functions, hooks and utilities wherever appropriate.
- Build reusable components when multiple parts of the application genuinely need them.
- Avoid duplicated business logic.
- Maintain separation of concerns.
- Use clear naming conventions.
- Keep components focused on their responsibilities.
- Avoid unnecessarily large files and tightly coupled modules.
- Do not introduce abstractions that add complexity without practical value.

---

# 7. Phase 5: Data Integrity and Exception Handling

Implement proper validation and handling for both expected and unexpected situations.

At minimum, test:

- Empty JSON.
- Invalid JSON syntax.
- Missing required fields.
- Null values.
- Unexpected data types.
- Invalid dates.
- Different date formats.
- Duplicate filing IDs.
- Duplicate records.
- Revised filings.
- Missing financial years.
- Mixed financial units.
- Negative revenue or profit.
- Zero values.
- Extremely large financial values.
- Unusual financial fluctuations.
- Missing financial information.
- Unsupported filing types.
- Very large datasets.
- No financial records.
- No business events.

Additional cases should be identified during implementation.

### Financial correctness

- Convert financial values into a common internal unit before performing calculations.
- Retain original units and values for traceability.
- Handle negative profits correctly.
- Do not calculate misleading growth percentages when the previous value is zero or negative.
- Clearly identify missing years instead of treating them as zero.
- Handle revised filings using an explicit, explainable selection rule.
- Show appropriate warnings when figures cannot be reliably compared.
- Never invent missing financial information.

### AI and anomaly handling

If AI is used:

- Clearly distinguish AI-generated interpretations from verified calculations.
- Do not let AI modify original records.
- Provide reasons for identified anomalies.
- Avoid presenting assumptions as established facts.
- Do not invent business explanations for financial changes.
- Do not use AI unnecessarily when deterministic logic is more reliable.

---

# 8. Phase 6: Internal Documentation and Error Logs

Maintain the following three internal Markdown files.

These files are for development accountability and must NOT be pushed to GitHub.

### A. module-log.md

Maintain one consolidated file containing a short entry for every module.

For each module, record:

- Module name.
- What was implemented.
- Testing performed.
- Current status.
- Important unresolved issues, if any.

Keep entries concise. Do not write lengthy development explanations.

### B. ai-automated-corrections.md

Maintain a record of genuine mistakes, inconsistencies or implementation issues independently discovered by you.

For every actual correction, record:

- Mistake identified.
- Where it was found.
- Correction implemented.
- Reason for the correction.
- Why this solution was selected.
- Whether the correction changes only internal processing or affects displayed results.

Do not record ordinary feature development as an error correction.

### C. dhiraj-found-mistakes.md

Whenever I identify a mistake, record it separately.

For each issue, document:

- Mistake identified by Dhiraj.
- What was incorrect.
- Specific solution implemented.
- Why that solution was selected.
- Why alternative solutions were not selected, where relevant.

Do not merge my findings into the AI correction log.

**Critical rules for all three files:**

- Never fabricate mistakes, corrections, tests or completed work.
- Never add hypothetical errors as if they actually occurred.
- Never create artificial entries to make the files look populated.
- If no mistakes are found, leave the corresponding correction file empty.
- Update logs as development progresses, not just at the end.

Store these files in an appropriate internal documentation directory and add the directory or individual files to `.gitignore`.

---

# 9. Phase 7: Git and GitHub Workflow

Maintain a clean, professional Git history.

### Module-wise commits

- Commit logically completed modules separately.
- Use meaningful, descriptive commit messages.
- Avoid mixing unrelated changes into one commit.
- Do not make misleading commits.
- Do not commit broken or untested implementations.
- Review the staged changes before committing.

### Mandatory approval before every push

Before every `git push`:

1. Show the module being pushed.
2. Show the proposed commit message.
3. Show the files and changes included.
4. Mention the tests completed and their results.
5. Wait for my explicit approval.

I may request changes to the commit message or staged changes.

Do not push until I approve the exact proposed push.

This approval requirement applies to every push, including later updates and final deployment-related pushes.

### Git security

Never push:

- API keys.
- Access tokens.
- Passwords.
- Private credentials.
- `.env` files.
- Local configuration containing secrets.
- Internal error logs.
- Module development logs.
- AI correction logs.
- User correction logs.
- Private testing or debugging artifacts.

Use `.gitignore` appropriately.

Never expose API keys or private credentials in frontend code, browser responses, public repositories or client-side environment variables.

Keep secrets on the server side and use environment variables or an appropriate secure configuration mechanism.

Before every push, inspect staged files for accidental sensitive information.

If a secret is accidentally committed, do not assume deleting the file is sufficient. Address the exposure appropriately.

### README.md

The public repository should contain a clean, professional README explaining:

- The problem being solved.
- The project's purpose.
- Key features.
- Technology stack.
- High-level architecture.
- How the application works.
- Installation and setup.
- Environment configuration, without exposing secrets.
- How to run and test the project.

Do not put internal development logs or correction histories in the public README.

---

# 10. Phase 8: Testing and Final Quality Assurance

Test the entire application, not just individual modules.

Verify:

### Functional testing
- Correct data ingestion.
- Accurate financial calculations.
- Correct filing selection.
- Correct chronological ordering.
- Accurate business timeline.
- Proper anomaly identification.
- Correct business insights.
- Proper handling of missing information.

### UI/UX testing
- Desktop layout.
- Tablet layout.
- Mobile layout.
- Responsive charts.
- Text readability.
- Consistent spacing.
- Loading states.
- Empty states.
- Error states.
- Long datasets and content overflow.

### Integration testing
- Correct communication between modules.
- No duplicate or conflicting business logic.
- No unexpected data loss.
- No silent failures.
- No broken functionality after integration.

### Final review

Before declaring the project complete:

- Run all relevant automated tests.
- Perform a complete end-to-end test.
- Review browser console errors.
- Review server errors.
- Check security and secret exposure.
- Check Git status and repository cleanliness.
- Verify that the original JSON file remains unchanged.
- Verify that internal logs are not tracked by Git.
- Report any remaining limitations honestly.

Never claim that something has been tested if it has not actually been tested.

---

# 11. Non-Negotiable Development Rules

These instructions override convenience and development shortcuts.

1. Do not start implementation before architecture approval.
2. Do not modify the original JSON testing file.
3. Do not add or remove features without asking me.
4. Do not change approved functionality without discussing it first.
5. Do not bypass errors simply to make the application work.
6. Do not apply temporary fixes or hardcoded workarounds to hide underlying problems.
7. Investigate root causes and implement proper solutions.
8. Do not silently ignore failed tests.
9. Do not invent data, business events, financial figures or corrections.
10. Do not expose API keys or sensitive information.
11. Do not push anything without my explicit approval.
12. Do not duplicate existing functionality unnecessarily.
13. Do not sacrifice data accuracy for visual presentation.
14. Do not sacrifice mobile usability for desktop appearance.
15. Do not claim completion without verification.

If you encounter an issue that requires changing the approved scope or making a significant architectural decision, stop and ask me before proceeding.

---

# 12. Communication and Reporting Style

Keep communication concise, factual and development-focused.

Do not unnecessarily elaborate on routine implementation details.

At the end of each module, provide a short report in this format:

**Module:** [Module name]

- Implemented: [What was completed]
- Tests: [Tests performed]
- Result: [Passed / Failed / Partially completed]
- Issues: [Actual unresolved issues, if any]
- Git: [Commit status and proposed push details]

Never claim a module is complete if its required tests are failing.

---

# 13. Your First Task: Planning Only

For now, perform ONLY the following:

1. Inspect the existing project.
2. Study the complete JSON testing file.
3. Identify data-quality issues and potential edge cases.
4. Evaluate the appropriate technology stack.
5. Design the system architecture.
6. Break the implementation into logical modules.
7. Define the testing and documentation strategy.
8. Present the complete implementation plan.

**Do not modify any project files, install packages, write code, create commits or push anything at this stage.**

Present your findings and wait for my explicit approval before proceeding.

The objective is not simply to build a dashboard that looks attractive. It is to build a reliable, transparent and maintainable system that converts messy company filings into an accurate and understandable business story.</WritingBlock>

---

## My additional recommendations

There are three things I deliberately strengthened in this version.

**1. Don't force AI to correct suspicious financial data.**

For example, the revenue for FY 2023-24 is ₹8.91 lakh, whereas FY 2022-23 is ₹638 lakh. It might be a unit error, but the system cannot establish that from the JSON alone. It should flag the decline and explain the uncertainty.

**2. Keep the three internal files separate.**

I recommend this structure:

```text
project/
├── src/
├── public/
├── tests/
├── internal-docs/
│   ├── module-log.md
│   ├── ai-automated-corrections.md
│   └── dhiraj-found-mistakes.md
├── .gitignore
├── README.md
└── package.json
```

The `internal-docs/` directory should be Git-ignored.

**3. Use a deterministic financial engine.**

Financial calculations, unit conversion, duplicate detection and revised-filing selection should primarily use predictable, testable code. AI should help explain findings in business-friendly language, not decide what the financial numbers should be.

**My strongest recommendation:** Keep the approval gates exactly as written. In particular, the first approval gate prevents an AI coding agent from making dozens of architectural decisions and modifying your existing project before you have reviewed its approach.

This prompt is ready to give to your coding agent.

---

## Human (12/29/2026, 5:21:48 PM):

prompt is good just we should merge the mistake md files instead of keeping both or u have any specific reason to keep them seperate answer in one line and also we should not log every error which leads to wasting tokens, only log important or necessary errors so that we should not repeat them in future only that kind of errors should be logged now explain me in one line why we should keep seperate or why we should merge them and give refined version of the whole prompt

---

## ChatGPT (12/29/2026, 5:21:53 PM):

**Merge them into one `mistakes-and-corrections.md` with two sections (AI-identified and Dhiraj-identified):** separate files add unnecessary maintenance, while sections preserve who identified each mistake; log only significant errors, root causes and lessons that prevent recurrence—not routine errors or temporary debugging issues.

I would also add one important rule: **do not spend tokens documenting every small issue; prioritize errors that reveal a deeper problem, affect correctness/security, or could realistically happen again.**

## Refined final prompt

<WritingBlock id="73921" variant="document"># Project: Company Filings Storytelling Dashboard

## 1. Your Role

Act as a Senior Software Architect, Full-Stack Developer, UI/UX Designer, Data Engineer and QA Engineer.

Your responsibility is to build a professional, responsive web application that transforms raw company filing records into an understandable business story.

Think like an experienced product engineer. Prioritize correctness, maintainability, usability, data integrity and transparency over development speed.

**Do not start coding immediately. Follow the development workflow and approval requirements strictly.**

---

# 2. Project Objective

### The task: Tell a company's story

Companies file forms every year, and their raw filing history is difficult for business owners to understand.

Build an application that converts a company's filings into a meaningful visual narrative that a business owner can understand within one minute.

The application should:

1. Present the company's journey year by year.
2. Show how revenue and profit have changed over time.
3. Highlight important business events, including incorporation, director changes, share allotments, loans, repayments and annual returns.
4. Identify problems, inconsistencies, missing information and unusual patterns.
5. Explain important data-quality issues, how they were handled and why that approach was selected.
6. Work seamlessly on mobile phones, tablets and desktop screens.

### User experience requirements

- The interface must be intuitive without requiring instructions.
- Present the most important business insights immediately.
- Use clear visual hierarchy, appropriate typography, consistent spacing and a professional colour palette.
- Charts must be understandable without technical knowledge.
- Avoid unnecessary animations, excessive cards, visual clutter and decorative elements that do not add value.
- Every design decision should have a usability or information-design justification.
- Prioritize responsive design from the beginning, not as a final adjustment.
- Ensure that important information is not hidden behind unnecessary interactions.

---

# 3. Phase 1: Inspect and Understand the Existing Project

Before making any changes:

1. Inspect the complete existing project structure.
2. Understand its current framework, dependencies, architecture and implementation.
3. Identify reusable components, functions, utilities and existing configurations.
4. Locate and inspect the provided JSON testing file.
5. Understand its complete schema, field types, relationships and data patterns.
6. Identify existing errors, limitations and potential architectural problems.
7. Determine whether the existing implementation can be extended or needs restructuring.

Do not assume the project is empty or that an entirely new implementation is necessary.

### Mandatory JSON analysis

The provided JSON file is test data, not production data.

Use it to understand and evaluate the system before deciding the architecture.

Pay particular attention to:

- Duplicate filing IDs and duplicate records.
- Inconsistent date formats.
- Original and revised financial statements.
- Missing financial years.
- Different financial units (rupees, lakhs and crores).
- Negative profits and losses.
- Unusual revenue or profit movements.
- Chronological inconsistencies between business events.
- Missing, null or unexpected fields.
- Relationships between different filing types.

These are examples, not an exhaustive list. Identify other relevant cases as well.

### Data integrity rules

- Never modify, overwrite, rename or delete the original JSON testing file.
- Never silently discard records.
- Never assume an unusual value is incorrect just because it looks suspicious.
- Distinguish confirmed duplicates, potential duplicates, anomalies, missing data and legitimate business events.
- Preserve original values and maintain traceability whenever data is normalized or corrected.
- Corrections must happen in the application's processing layer, never in the original JSON.
- If the available data cannot establish the correct value, flag it instead of inventing one.

---

# 4. Phase 2: Technology Selection and System Architecture

After inspecting the project and JSON, independently evaluate and decide the most appropriate technology stack.

Consider:

- Frontend framework.
- Backend architecture, if required.
- Data processing and normalization.
- Database requirements, if any.
- Charting and visualization library.
- UI component library, if useful.
- Validation and error-handling approach.
- Testing framework.
- Deployment architecture.

Do not introduce unnecessary technologies or dependencies.

Prefer a simple, scalable architecture over an unnecessarily complicated one.

### System design

Prepare a complete but concise system design covering:

1. Overall architecture.
2. Data ingestion and validation.
3. Data normalization and processing.
4. Duplicate and revised filing management.
5. Financial calculations and aggregation.
6. Business-event extraction.
7. Anomaly detection and data-quality reporting.
8. Insight generation.
9. Frontend presentation.
10. Error and exception handling.
11. Testing strategy.

Explain how data moves through the application, from the original JSON to the final business dashboard.

Clearly distinguish deterministic data-processing rules from AI-generated interpretations.

Financial calculations and data corrections must never depend on unsupported AI assumptions.

---

# 5. Phase 3: Module-wise Development Plan

Divide the complete project into logical, independently testable modules.

For every module, specify:

- Module name.
- Its responsibility.
- What will be implemented.
- Dependencies on other modules.
- Components/functions that can be reused.
- How the module will be tested.
- Expected completion criteria.

Possible modules include:

1. Project foundation and architecture.
2. JSON ingestion and schema validation.
3. Data cleaning and normalization.
4. Duplicate and revised filing management.
5. Financial calculations and aggregation.
6. Business timeline and event extraction.
7. Anomaly detection and data-quality reporting.
8. Business insights and narrative generation.
9. Dashboard UI and financial visualizations.
10. Responsive design.
11. Exception handling and empty states.
12. Integration testing and final quality assurance.

You may modify, combine or divide these modules according to your architectural analysis.

Do not introduce unnecessary modules just to increase the development count.

### Approval Gate 1: Architecture and Planning

Once the inspection and planning are complete, present:

- Your understanding of the project.
- Findings from the JSON analysis.
- Recommended technology stack and justification.
- System architecture.
- Module-wise implementation plan.
- Proposed UI/UX direction.
- Testing strategy.
- Potential risks and unresolved decisions.

Keep the report concise but technically complete.

**STOP HERE. Do not write code, modify files, install dependencies or begin implementation until I explicitly approve the plan.**

Wait for my feedback. If I request changes, revise the plan and seek approval again.

---

# 6. Phase 4: Module-wise Implementation

After receiving approval, implement the project one module at a time.

For each module, follow this process:

1. Review the approved module requirements.
2. Inspect existing code and identify reusable functionality.
3. Implement the module.
4. Test its individual functionality.
5. Test relevant edge cases.
6. Check integration with previously completed modules.
7. Investigate and fix errors properly.
8. Review code quality and remove unnecessary duplication.
9. Update the internal module log.
10. Present a concise completion report.

Do not mark a module complete just because its interface renders or its code executes without crashing.

A module is complete only when its expected functionality has been implemented and its relevant tests pass.

### Reusability requirements

- Reuse existing components, functions, hooks and utilities wherever appropriate.
- Build reusable components when multiple parts of the application genuinely need them.
- Avoid duplicated business logic.
- Maintain separation of concerns.
- Use clear naming conventions.
- Keep components focused on their responsibilities.
- Avoid unnecessarily large files and tightly coupled modules.
- Do not introduce abstractions that add complexity without practical value.

---

# 7. Phase 5: Data Integrity and Exception Handling

Implement proper validation and handling for expected and unexpected situations.

At minimum, test:

- Empty JSON.
- Invalid JSON syntax.
- Missing required fields.
- Null values.
- Unexpected data types.
- Invalid dates.
- Different date formats.
- Duplicate filing IDs.
- Duplicate records.
- Revised filings.
- Missing financial years.
- Mixed financial units.
- Negative revenue or profit.
- Zero values.
- Extremely large financial values.
- Unusual financial fluctuations.
- Missing financial information.
- Unsupported filing types.
- Very large datasets.
- No financial records.
- No business events.

Identify and test additional relevant cases during implementation.

### Financial correctness

- Convert financial values into a common internal unit before performing calculations.
- Retain original units and values for traceability.
- Handle negative profits correctly.
- Do not calculate misleading growth percentages when the previous value is zero or negative.
- Clearly identify missing years instead of treating them as zero.
- Handle revised filings using an explicit, explainable selection rule.
- Show appropriate warnings when figures cannot be reliably compared.
- Never invent missing financial information.

### AI and anomaly handling

If AI is used:

- Clearly distinguish AI-generated interpretations from verified calculations.
- Do not let AI modify original records.
- Provide reasons for identified anomalies.
- Avoid presenting assumptions as established facts.
- Do not invent business explanations for financial changes.
- Do not use AI unnecessarily when deterministic logic is more reliable.

---

# 8. Phase 6: Internal Documentation and Mistake Tracking

Maintain exactly TWO internal Markdown files.

These files are for development accountability and must NOT be pushed to GitHub.

### A. module-log.md

Maintain one consolidated file containing a short entry for every module.

For each module, record:

- Module name.
- What was implemented.
- Important tests performed.
- Current status.
- Important unresolved issues, if any.

Keep entries concise. Do not write lengthy development explanations.

### B. mistakes-and-corrections.md

Maintain one consolidated mistake-tracking file with TWO separate sections.

**Section 1: AI-Identified Mistakes and Corrections**

Record significant mistakes independently discovered by you.

**Section 2: Dhiraj-Identified Mistakes and Corrections**

Record significant mistakes identified by me during development.

For each important mistake, record:

- Who identified it.
- What was incorrect.
- Root cause, if established.
- Specific correction implemented.
- Why this solution was selected.
- Why an alternative solution was not selected, if relevant.
- An important lesson or preventive measure to avoid recurrence.

### What qualifies for logging?

Log only meaningful issues that are worth remembering to prevent future mistakes.

Examples:

- Incorrect financial calculations or business logic.
- Data corruption or unintended data loss.
- Incorrect handling of duplicate or revised records.
- Architectural decisions that caused significant problems.
- Security vulnerabilities.
- Repeated implementation mistakes.
- Important edge cases that were initially overlooked.
- Incorrect assumptions that affected the application's behaviour.
- Significant integration or compatibility issues.

### What should NOT be logged?

- Every minor coding error.
- Routine syntax mistakes.
- Temporary debugging issues.
- Ordinary warnings that do not affect functionality.
- Small styling adjustments.
- Every failed test that was immediately resolved without revealing a meaningful underlying problem.
- Normal development activities or feature implementation.

**Critical rules:**

1. Do not fabricate mistakes, corrections, root causes or lessons.
2. Do not add hypothetical errors as if they actually occurred.
3. Do not create artificial entries to populate the file.
4. Do not log an issue merely because it occurred.
5. Log only issues that have meaningful future reference or prevention value.
6. Keep each entry short and useful.
7. Do not repeat the same mistake across multiple entries.
8. If no significant mistakes are identified, leave the corresponding section empty.
9. Update the file when a qualifying issue is resolved, not just at the end.

Store both files in an appropriate internal documentation directory and add them to `.gitignore`.

---

# 9. Phase 7: Git and GitHub Workflow

Maintain a clean, professional Git history.

### Module-wise commits

- Commit logically completed modules separately.
- Use meaningful, descriptive commit messages.
- Avoid mixing unrelated changes into one commit.
- Do not make misleading commits.
- Do not commit broken or untested implementations.
- Review staged changes before committing.

### Mandatory approval before every push

Before every `git push`:

1. Show the module being pushed.
2. Show the proposed commit message.
3. Show the files and changes included.
4. Mention relevant tests completed and their results.
5. Wait for my explicit approval.

I may request changes to the commit message or staged changes.

Do not push until I approve the exact proposed push.

This requirement applies to every push, including later updates and final deployment-related pushes.

### Git security

Never push:

- API keys.
- Access tokens.
- Passwords.
- Private credentials.
- `.env` files.
- Local configuration containing secrets.
- Internal error logs.
- Module development logs.
- Mistake and correction logs.
- Private debugging artifacts.

Use `.gitignore` appropriately.

Never expose API keys or private credentials in frontend code, browser responses, public repositories or client-side environment variables.

Keep secrets on the server side and use environment variables or an appropriate secure configuration mechanism.

Before every push, inspect staged files for accidental sensitive information.

If a secret is accidentally committed, do not assume deleting the file is sufficient. Address the exposure appropriately.

### README.md

The public repository should contain a clean, professional README explaining:

- The problem being solved.
- The project's purpose.
- Key features.
- Technology stack.
- High-level architecture.
- How the application works.
- Installation and setup.
- Environment configuration, without exposing secrets.
- How to run and test the project.

Do not put internal development logs or mistake histories in the public README.

---

# 10. Phase 8: Testing and Final Quality Assurance

Test the entire application, not just individual modules.

### Functional testing

- Correct data ingestion.
- Accurate financial calculations.
- Correct filing selection.
- Correct chronological ordering.
- Accurate business timeline.
- Proper anomaly identification.
- Correct business insights.
- Proper handling of missing information.

### UI/UX testing

- Desktop layout.
- Tablet layout.
- Mobile layout.
- Responsive charts.
- Text readability.
- Consistent spacing.
- Loading states.
- Empty states.
- Error states.
- Long datasets and content overflow.

### Integration testing

- Correct communication between modules.
- No duplicate or conflicting business logic.
- No unexpected data loss.
- No silent failures.
- No broken functionality after integration.

### Final review

Before declaring the project complete:

- Run all relevant automated tests.
- Perform a complete end-to-end test.
- Review browser console errors.
- Review server errors.
- Check security and secret exposure.
- Check Git status and repository cleanliness.
- Verify that the original JSON file remains unchanged.
- Verify that internal logs are not tracked by Git.
- Report any remaining limitations honestly.

Never claim that something has been tested if it has not actually been tested.

---

# 11. Non-Negotiable Development Rules

These instructions override convenience and development shortcuts.

1. Do not start implementation before architecture approval.
2. Do not modify the original JSON testing file.
3. Do not add or remove features without asking me.
4. Do not change approved functionality without discussing it first.
5. Do not bypass errors simply to make the application work.
6. Do not apply temporary fixes or hardcoded workarounds to hide underlying problems.
7. Investigate root causes and implement proper solutions.
8. Do not silently ignore failed tests.
9. Do not invent data, business events, financial figures or corrections.
10. Do not expose API keys or sensitive information.
11. Do not push anything without my explicit approval.
12. Do not duplicate existing functionality unnecessarily.
13. Do not sacrifice data accuracy for visual presentation.
14. Do not sacrifice mobile usability for desktop appearance.
15. Do not claim completion without verification.
16. Do not waste tokens documenting routine errors or insignificant debugging events.
17. Do not make unapproved architectural or scope changes.

If you encounter an issue that requires changing the approved scope or making a significant architectural decision, stop and ask me before proceeding.

---

# 12. Communication and Reporting Style

Keep communication concise, factual and development-focused.

Do not unnecessarily elaborate on routine implementation details.

At the end of each module, provide a short report in this format:

**Module:** [Module name]

- Implemented: [What was completed]
- Tests: [Relevant tests performed]
- Result: [Passed / Failed / Partially completed]
- Issues: [Important unresolved issues, if any]
- Git: [Commit status and proposed push details]

Do not repeat information already recorded in the internal documentation unless necessary.

Never claim a module is complete if its required tests are failing.

---

# 13. Your First Task: Planning Only

For now, perform ONLY the following:

1. Inspect the existing project.
2. Study the complete JSON testing file.
3. Identify data-quality issues and potential edge cases.
4. Evaluate the appropriate technology stack.
5. Design the system architecture.
6. Break the implementation into logical modules.
7. Define the testing and documentation strategy.
8. Present the complete implementation plan.

**Do not modify any project files, install packages, write code, create commits or push anything at this stage.**

Present your findings and wait for my explicit approval before proceeding.

The objective is not simply to build a dashboard that looks attractive. It is to build a reliable, transparent and maintainable system that converts messy company filings into an accurate and understandable business story.</WritingBlock>

**Final recommendation:** This version is stricter about data integrity, but lighter on unnecessary documentation. It preserves accountability without turning development into a logging exercise.

---

## Human (12/29/2026, 6:11:18 PM):

> 📎 Attachment: image.webp (74.9 KB)
> 📎 Attachment: image(1).webp (16.0 KB)

why did it mention made up we used the json to show these all but if user uploaded their JSON and it would still say made up then that will be very disappointing to our users do not show sample or user uploaded just we can show there the name of uploaded json file right? also see the hovering effect should be on charts rather than the whole block tell it to fix that too also see that the agent didnt write that company name in code because what if user uploaded another companys data and then we accidentally kept this company name this is also one big major concern ask it to check and fix all these issues

---

## ChatGPT (12/29/2026, 6:11:28 PM):

You're right. These are not just cosmetic issues; the company-name hardcoding is a **major data-integrity and reusability risk**.

There are four things the agent must fix:

1. **Remove the fabricated-data disclaimer:** Never display "This company and every figure are made up." Remove the JSON `note` from the user-facing UI. Instead, display the actual JSON filename, such as `filings.json`.
2. **Dynamic company information:** Extract the company name, financial years, figures and other information from the currently loaded JSON. Nothing specific to Tarangini should be hardcoded.
3. **Chart hover behaviour:** Hover effects and tooltips should work on individual chart elements (bars/data points), not the entire chart card or container.
4. **Complete audit:** Search the entire codebase for hardcoded company names, figures, labels and sample-specific assumptions, and fix all instances.

Here is the instruction I would give your coding agent.

## Implementation correction prompt

<WritingBlock id="83162" variant="standard"># Required Corrections: Dynamic Data, UI and Chart Interactions

I reviewed the current implementation and identified several important issues. Inspect the existing code and the attached screenshots carefully, then investigate and fix the following problems.

These corrections are important for making the application genuinely reusable for different companies and different JSON files.

## 1. Remove the fabricated-data disclaimer

Currently, the dashboard displays:

"This company and every figure are made up."

This is incorrect for the actual application experience.

The JSON contains a `note` field explaining that the provided development dataset is fictional. However, this is internal information about the testing dataset, not a permanent UI message.

Required changes:

- Remove this disclaimer completely from the dashboard.
- Do not display the JSON `note` field as a disclaimer.
- Do not display labels such as "Sample Company", "Sample Data" or "User Uploaded Data".
- Instead, dynamically display the actual JSON filename currently being used.

For example:
- `filings.json`
- `company-data.json`
- `annual-accounts.json`

The filename must come from the actual loaded file, not a hardcoded string.

If no filename is available, use an appropriate neutral fallback.

Do not introduce unnecessary labels or additional UI elements.

## 2. Eliminate all hardcoded company-specific information

This is a major concern.

Currently, the dashboard displays:

"Tarangini Packaging Private Limited"

This company name must never be permanently hardcoded into the application.

The application must work with JSON files belonging to completely different companies without requiring code changes.

### Required behaviour

- Extract the company name dynamically from the JSON `company` field.
- Extract the financial years from the available filing records.
- Calculate the reporting period dynamically.
- Generate revenue and profit summaries from the currently loaded dataset.
- Generate the business timeline from the actual filing records.
- Calculate shareholder changes and other business events dynamically.
- Generate data-quality reports based on the actual input.
- Update all dashboard sections whenever a different JSON file is loaded.

### Perform a complete codebase audit

Search the entire project for:

- Tarangini Packaging Private Limited.
- Hardcoded financial figures.
- Hardcoded financial years.
- Hardcoded revenue and profit values.
- Hardcoded shareholder counts.
- Hardcoded filing counts.
- Hardcoded data-quality notices.
- Hardcoded business events.
- Hardcoded company-specific narrative text.
- Any other assumptions based on the currently provided JSON.

Remove company-specific hardcoding wherever it affects application functionality.

Use the JSON data and reusable processing functions as the single source of truth.

**Important:** Do not simply replace the company name with another variable while leaving the financial calculations and other company-specific information hardcoded.

Audit the complete data flow, including:
1. JSON ingestion.
2. Data processing.
3. Financial calculations.
4. Business-event extraction.
5. Anomaly detection.
6. Dashboard summaries.
7. Chart data.
8. UI labels and reporting periods.

The only company-specific values allowed should be those dynamically obtained from the currently loaded dataset.

## 3. Correct chart hover interactions

I noticed that the hover interaction appears to affect the entire chart block instead of being properly associated with individual chart elements.

This needs to be corrected.

### Expected behaviour

- Hover interactions should work on individual bars, data points or other meaningful chart elements.
- Tooltips should appear when hovering over the corresponding data point or bar.
- Tooltips should display the correct financial year and reported value.
- Highlighting should apply only to the relevant chart element.
- Moving the cursor outside a chart element should remove its tooltip and active highlighting.
- The entire chart card/container must not behave as a single hover target.
- Do not apply unnecessary hover shadows, background changes or highlighting to the complete chart block.
- Maintain consistent behaviour across all charts.

Refer to the attached screenshots to understand the current behaviour and visual issue.

For the profit/loss chart specifically:
- Positive values must remain distinguishable from negative values.
- Negative profit bars must extend below the zero baseline.
- Suspicious unit mismatches must have their own visual treatment.
- Hovering over one year must not incorrectly highlight another year.
- Missing financial years must not appear as zero-valued financial results.

Keep the chart interactions precise, intuitive and consistent.

## 4. Verify that the application works with different companies

Do not limit testing to the existing Tarangini dataset.

Use the existing JSON as the primary regression test, without modifying it.

Additionally, create separate temporary test fixtures containing different fictional company names and financial records.

Verify that:

- The correct company name appears for each dataset.
- The correct filename appears.
- Reporting periods change dynamically.
- Revenue and profit figures change correctly.
- Business events are generated from the respective records.
- Data-quality notices reflect the respective dataset.
- Charts update correctly.
- No information from the previously loaded company remains visible.
- Switching between JSON files does not retain stale state.

Do not overwrite or modify the original testing JSON.

## 5. Review the overall UI after corrections

After implementing the changes:

- Review the header and remove unnecessary disclaimer text.
- Ensure the filename is displayed cleanly without making the header cluttered.
- Maintain the existing professional design direction.
- Preserve the current dashboard features and functionality.
- Ensure the corrected charts work properly on desktop and mobile.
- Check that longer company names and filenames do not break the layout.

Do not redesign unrelated sections or introduce additional features.

## 6. Testing and reporting

Test every affected module and verify the complete data flow.

Specifically check:

1. Original JSON dataset.
2. Different company name.
3. Different financial figures.
4. Different financial years.
5. Different JSON filename.
6. Missing company field.
7. Invalid JSON.
8. Switching between multiple datasets.
9. Chart hover and tooltip behaviour.
10. Mobile responsiveness.

Update `module-log.md` with the relevant implementation and testing results.

Add entries to `mistakes-and-corrections.md` only if a significant issue or root cause was discovered that is worth remembering to prevent future mistakes. Do not log routine debugging errors.

### Git approval requirement

Do not push anything automatically.

Before pushing, show me:
- Files changed.
- Summary of corrections.
- Tests performed and results.
- Proposed commit message.

Wait for my explicit approval before every push.

### Final instruction

Treat dynamic data handling as a core architectural requirement, not a cosmetic improvement.

The application must be company-independent and dataset-independent. A user should be able to upload a valid JSON file belonging to another company and receive an accurate dashboard without changing a single line of application code.

Fix the underlying causes rather than applying superficial UI changes.

First inspect the existing implementation, identify the exact causes and then implement these corrections within the approved project architecture.</WritingBlock>

**One additional thing worth checking:** When a user uploads a second JSON file, make sure the dashboard completely replaces the previous dataset rather than retaining old company information, chart values, anomaly notices or cached calculations. This is an important regression test for a multi-company application.

---

## Human (12/29/2026, 6:30:27 PM):

> 📎 Attachment: Screenshot 2026-12-29 182359.webp (58.4 KB)

how is this a business story also can't it use simple english like whats verbatim?\
also the box can't be clcikable of flags and criticla audits? also there is so much scroliing for different different sections?like as a user i won't even understand what i want to see read and how to read, it's very bad experience for a user, fix the requirements Companies file forms every year, and the raw list is hard to read. Build a page that turns one made-up company’s filings into a story a business owner understands in a minute. It should:

- Show what happened to the company, year by year
- Show how revenue and profit changed
- Find the problems hidden in the data, and tell the reader how you handled them
- Make it work as well on a phone as on a laptop

we wanted business owner understanding in a minute but as a user i didnt understand whats in the dashboard

we wanted production ready ui so why does these all labelings are present like deterministic client side analysis and all? also why are u showing loss as negative profits? can't we use loss as a term?

give a detailed prompt to fix all these issues

---

## ChatGPT (12/29/2026, 6:30:33 PM):

You're identifying a fundamental product-design problem: **the dashboard is presenting financial information, but it isn't explaining the company's story.**

A business owner shouldn't have to interpret charts, understand technical terminology, or figure out which section to read first.

The experience should answer five questions almost immediately:

1. What happened to this company?
2. Is the company growing or struggling?
3. How have its revenue and profits changed?
4. What important events or problems should I know about?
5. Can I trust the information, and are there any gaps?

### What needs to change

- **Business narrative:** Replace generic summaries and technical bullet points with a chronological, readable explanation of the company's journey.
- **Simple English:** Use "reported without changes" instead of "preserved verbatim", "missing records" instead of technical data terminology, and "loss" instead of "negative profit".
- **Visual hierarchy:** Show the most important information first, followed by the financial story, company milestones and data-quality details.
- **Less scrolling:** Combine related information and use a compact layout. Avoid giving every small insight its own large card.
- **Useful interactions:** Clicking a data-quality summary should open the actual issues and explain them in plain English. It should not be a decorative, non-functional card.
- **Production-ready presentation:** Hide internal engineering terminology. The user should see business insights, not how the software processes data.

One particularly important financial correction: the 12,521.8% revenue growth shown in your screenshot is mathematically calculated, but the previous year's revenue is suspiciously low. Displaying that percentage without explaining the unusual comparison can seriously mislead a business owner.

---

## Detailed prompt for the coding agent

This prompt focuses on redesigning the actual user experience, not just changing labels and colours.

<WritingBlock id="58219" variant="document"># Major UX Redesign: Turn the Dashboard into a One-Minute Business Story

I have reviewed the current dashboard and its screenshots. The current implementation displays financial figures, charts, summary cards and data-quality information, but it does not successfully communicate the company's story to an ordinary business owner.

The objective of this task is to fix that fundamental problem.

**We are not building a financial analytics dashboard for accountants or developers. We are building a business storytelling application for ordinary business owners who want to understand a company's history and financial position within one minute.**

A user should be able to open the application, understand what happened to the company, identify its growth or difficulties, and notice important problems without needing instructions.

Study the existing implementation and screenshots before making changes.

---

# 1. Redesign the Entire Information Hierarchy

The current dashboard feels like a collection of unrelated sections.

It displays information, but does not guide the user through it.

Redesign the experience around a natural reading order.

The recommended order is:

1. Company overview and business story.
2. Financial performance.
3. Company's journey and important events.
4. Problems and things that need attention.
5. Supporting filing information, if needed.

The user should understand the main story before reaching detailed information.

Do not simply rearrange the existing cards. Rethink how the information should be presented.

### First screen: The one-minute business story

This is the most important part of the application.

When a user opens the dashboard, they should immediately see:

- Company name.
- Reporting period.
- Latest reported financial year.
- A short, meaningful explanation of the company's journey.
- Its most important financial development.
- Important positive or negative developments.
- Missing information or issues that require attention.

Do not make the user read five unrelated bullet points to understand the company.

Instead, generate a short, connected business narrative in simple English.

For example, based on the current testing dataset, the narrative could communicate:

"Tarangini Packaging started reporting its financial results in FY 2016-17 with a loss. It became profitable the following year and continued growing over the next two reported years. The company reported another loss in FY 2019-20, but returned to profit in its next available accounts. Its revenue increased substantially in the later reported years, although the FY 2023-24 figure appears unusually low and needs checking before comparing it with the latest year. The latest accounts show revenue of ₹11.25 crore and profit of ₹1.02 crore."

This is an illustrative narrative, not a fixed template.

The actual narrative must be generated from the uploaded dataset.

### Narrative generation rules

- Explain events in chronological order.
- Use short, connected sentences.
- Explain what happened rather than merely listing figures.
- Mention significant changes in revenue and profit.
- Mention important business events when supported by the filings.
- Mention missing financial years.
- Highlight unusual figures without inventing explanations.
- Explain uncertainty where necessary.
- Avoid repeating the same information in multiple places.
- Keep the main story concise enough to read in approximately one minute.

Do not invent reasons for revenue increases, losses, director changes or other business events.

For example, if revenue increased, say that revenue increased. Do not claim that the company expanded its operations unless the records actually establish that.

---

# 2. Use Simple, Natural and Business-Friendly English

The current dashboard contains terminology that ordinary users may not understand.

This is a business-facing product, not an engineering interface.

Avoid unnecessarily technical language.

Use the following replacements:

| Current terminology | Preferred terminology |
|---|---|
| Verbatim | Without changing the reported figures |
| Deterministic client-side analysis | Remove completely |
| Negative profits | Losses |
| Data ingestion | Remove from user-facing UI |
| Anomaly detection | Unusual figures |
| Data normalization | Remove from user-facing UI |
| Filing records | Company filings |
| Financial year coverage | Years with reported accounts |
| Critical data-quality flags | Important issues found |
| Audit notices | Review notes |
| Missing financial data | Missing financial information |
| Unit mismatch | Possible mistake in financial units |
| Revised filing | Updated accounts |

These are examples, not a fixed replacement dictionary.

Use natural language appropriate to the context.

### Important language requirements

- Avoid technical jargon.
- Avoid unnecessarily formal language.
- Avoid complicated financial terminology unless essential.
- Explain unfamiliar concepts briefly when they cannot be avoided.
- Prefer concise sentences.
- Do not use labels that sound like internal development or testing terminology.

A business owner should not need a financial or technical background to understand the dashboard.

---

# 3. Redesign Financial Performance Presentation

The financial section should answer:

- How much money did the company earn?
- How much profit did it make?
- Did it make a loss in any year?
- Is revenue increasing or decreasing?
- Is profit improving or declining?

### Revenue and profit

Present revenue and profit as two clearly understandable financial stories.

Use readable charts with:

- Clearly labelled financial years.
- Consistent financial units.
- Visible values.
- Understandable legends.
- Appropriate colours.
- Useful tooltips on individual bars or data points.

Do not overload the charts with unnecessary information.

### Use the correct business terminology

Do not describe losses as negative profits in user-facing text.

Use:

- Profit when the reported profit is positive.
- Loss when the reported profit is negative.

For example:

Instead of:
"Reported Profit: -₹22.60 L"

Display:
"Reported Loss: ₹22.60 L"

The underlying financial value must remain negative for calculations. Only its presentation should use the business-friendly term "Loss".

### Growth calculations

Do not display misleading growth percentages.

In particular:

- Do not calculate or display misleading growth percentages when the previous year's value is zero or negative.
- If the previous year has missing accounts, do not calculate growth.
- If the previous year's figure has a serious data-quality warning, explain that the comparison may be unreliable.
- If a growth percentage is mathematically correct but potentially misleading due to an unusual previous value, show a clear warning or avoid presenting it as a meaningful business trend.
- Never silently hide important limitations.

For the current testing dataset, FY 2023-24 revenue is unusually low compared with the surrounding reported years. Therefore, the FY 2024-25 growth percentage must not be presented as an ordinary, reliable growth achievement without explaining this issue.

### Financial unit selector

Retain the existing unit selector, but ensure:

- It updates all financial values consistently.
- It updates chart axes and tooltips.
- It does not change the original financial records.
- It uses the same unit consistently throughout the visible dashboard.

---

# 4. Create a Meaningful Company Timeline

A business story must explain what happened over time, not just show revenue and profit charts.

Create a clear chronological company timeline.

Include relevant events supported by the uploaded filings, such as:

- Company incorporation.
- First reported accounts.
- Profitable and loss-making years.
- Changes in directors.
- Share allotments.
- Loan registrations.
- Loan repayments.
- Changes in shareholders.
- Revised accounts.
- Missing financial years.
- Other important filing events.

### Timeline presentation

Each important event should communicate:

1. When it happened.
2. What happened.
3. Why the event matters, if its significance can be established from the data.

Use simple descriptions.

For example:

- "The company was incorporated."
- "The company reported its first loss."
- "The company became profitable."
- "A new director joined the company."
- "The company allotted additional shares."
- "Updated accounts were filed for this year."

Do not invent explanations for why events occurred.

Group related events when appropriate to avoid creating an unnecessarily long timeline.

The timeline should be visually compact, chronological and easy to scan.

---

# 5. Redesign Data Quality and Important Issues

The current data-quality section displays figures such as:

"2 critical · 3 warning"

"11 total audit notices"

These labels do not explain anything to the user.

A business owner wants to know what the actual problem is, not just how many problems the software detected.

### Required presentation

Use a simple heading such as:

"Things to Check"

Show a short summary of the most important issues.

Examples:

- "The FY 2023-24 revenue figure is unusually low compared with surrounding years."
- "One filing appears more than once."
- "The loan repayment date is earlier than the loan registration date."
- "Accounts for FY 2020-21 were not found."

These examples must be generated only when the actual dataset supports them.

### Interactive issue summary

The data-quality summary should be interactive.

When a user clicks the important-issues summary or an individual issue:

- Open a compact detail panel, expandable section or suitable modal.
- Explain the issue in simple English.
- Show the affected financial year or filing.
- Show the original reported information where relevant.
- Explain what the application did about it.
- Explain whether the figure was changed, retained, excluded from a comparison or left for review.

Do not make users navigate through several pages to understand one warning.

Use a clear visual distinction between:

- Important issues that may affect financial interpretation.
- Minor issues that do not prevent the dashboard from working.
- Missing information.
- Normal business events that are not errors.

Do not classify every unusual business result as a data error.

### Transparency

Never silently correct suspicious financial values.

For example, if an amount looks like a possible unit mistake:

- Preserve the original value.
- Display the concern.
- Explain that it needs verification.
- Do not invent a replacement value.

The user must be able to understand what information is reliable and what requires further checking.

---

# 6. Fix the Excessive Scrolling Problem

The current dashboard requires too much scrolling and presents too many separate blocks.

This creates a poor experience because users cannot easily identify what they should read first.

Redesign the page to reduce unnecessary vertical scrolling.

### Layout requirements

- Put the one-minute business story near the top.
- Present the most important financial information in a compact area.
- Place revenue and profit charts together where screen width allows.
- Avoid excessively tall cards.
- Avoid creating a separate large section for every small insight.
- Group related information logically.
- Use compact timelines and issue summaries.
- Avoid unnecessary blank space.
- Avoid repeating information already visible elsewhere.

### Information prioritization

Not every piece of information deserves equal visual importance.

Prioritize:

1. Main business story.
2. Latest revenue and profit.
3. Major financial changes.
4. Important company events.
5. Issues requiring attention.
6. Supporting details.

Use progressive disclosure: show the essential information first and let users open additional details when needed.

Do not hide the main business story or important warnings behind tabs or collapsed sections.

### Scrolling target

On a normal desktop screen, aim to make the core business story, key financial figures and primary charts visible with minimal scrolling.

Additional company events and detailed issue explanations can appear below.

Do not force every section into the first screen if doing so makes the interface cramped.

On mobile, prioritize readability and logical vertical flow over forcing a desktop-style layout into a narrow screen.

---

# 7. Production-Ready UI: Remove Internal Technical Labels

The dashboard must look and feel like a finished commercial product.

Do not expose internal implementation terminology to business owners.

Remove user-facing labels or descriptions such as:

- Deterministic client-side analysis.
- Data normalization.
- Processing engine.
- JSON ingestion.
- Internal analysis.
- AI processing details.
- Development or debugging terminology.
- Technical explanations of how the dashboard was generated.

These may exist in code, internal logs or developer documentation, but they do not belong in the customer-facing interface.

The user needs the result, not an explanation of the software architecture.

Keep the interface professional, simple and trustworthy.

---

# 8. Improve Cards, Clickability and Interactions

Review all existing dashboard cards and interactive elements.

Do not make elements clickable without a meaningful action.

### Required behaviour

- The important-issues card should open the relevant issue details.
- Clicking an individual warning should show its explanation.
- Chart bars and data points should have individual hover interactions.
- Tooltips should show the correct year and financial value.
- Navigation elements should perform their advertised actions.
- Buttons should provide visible and understandable feedback.

If a card is only informational and has no useful destination or expanded detail, keep it non-clickable.

Do not apply hover effects to entire chart containers when the intended interaction belongs to individual chart elements.

Maintain consistent interaction behaviour across desktop, tablet and mobile.

---

# 9. Dynamic Data and Company Independence

All improvements must preserve the existing dynamic-data architecture.

The application must not be designed around Tarangini Packaging Private Limited or any other particular company.

Everything must come from the currently uploaded JSON:

- Company name.
- Reporting period.
- Revenue.
- Profit and losses.
- Financial trends.
- Business events.
- Shareholder information.
- Data-quality issues.
- Business narrative.
- Financial charts.

Do not hardcode company-specific information, financial values or business explanations.

Test using the original JSON and additional temporary test fixtures belonging to different fictional companies.

Verify that uploading another company's JSON completely replaces the previous dataset, including all summaries, charts, warnings, timeline events and calculated values.

Do not modify the original JSON.

---

# 10. Preserve the Existing Project and Approved Scope

This is a UX and presentation improvement, not permission to rebuild the entire application unnecessarily.

Before implementation:

1. Inspect the current dashboard.
2. Identify the exact components responsible for the problems.
3. Identify reusable components and existing functionality.
4. Propose the changes needed.
5. Identify any changes that would affect existing features or architecture.

Do not remove existing functionality or introduce unrelated features.

Preserve the approved data-processing rules, financial calculations, security requirements and Git workflow.

If a significant architectural or scope change becomes necessary, ask me before proceeding.

---

# 11. Testing and Validation

Test the redesigned experience with the existing JSON and different company datasets.

### Business-story testing

Verify that an ordinary user can understand:

- What happened to the company.
- Whether it reported profits or losses.
- How revenue changed.
- What important business events occurred.
- What information is missing.
- Which figures require checking.

### Financial testing

Verify:

- Revenue calculations.
- Profit and loss calculations.
- Unit conversion.
- Growth percentages.
- Missing financial years.
- Suspicious unit comparisons.
- Revised accounts.

### Interaction testing

Verify:

- Individual chart hover behaviour.
- Correct chart tooltips.
- Clickable issue summaries.
- Issue detail panels.
- Expandable sections.
- No decorative or non-functional clickable elements.

### Responsive testing

Verify:

- Desktop.
- Tablet.
- Mobile.

Check text wrapping, chart readability, card sizes, scrolling and interaction behaviour.

### Usability review

Evaluate the dashboard from the perspective of someone who has never seen it before and has no technical or accounting background.

Ask:

"Can this person understand the company's business story within one minute without anyone explaining the dashboard?"

If not, simplify the presentation further.

Do not consider the redesign complete just because it looks visually attractive.

---

# 12. Documentation and Git Requirements

Continue using the existing internal documentation structure.

Update `module-log.md` with concise implementation and testing results.

Update `mistakes-and-corrections.md` only if a significant recurring or important issue was discovered.

Do not waste tokens logging routine debugging errors.

Do not expose internal logs or testing artifacts in the public repository.

Before every Git push:

- Show the changed files.
- Explain the completed changes.
- Show test results.
- Provide the proposed commit message.
- Wait for my explicit approval.

Never push without my approval.

---

# 13. Final Acceptance Criteria

The redesign will be considered successful only when:

1. A business owner can understand the company's story within approximately one minute.
2. The dashboard reads like a business narrative, not a collection of unrelated financial cards.
3. The language is simple and understandable.
4. Revenue, profit and losses are presented correctly.
5. Important company events are shown chronologically.
6. Data-quality issues explain actual problems rather than merely displaying counts.
7. Clicking an issue provides meaningful details.
8. Chart hover interactions work on individual data points.
9. The interface has significantly less unnecessary scrolling.
10. Technical implementation terminology is absent from the customer-facing UI.
11. Different company JSON files produce completely different and accurate dashboards.
12. Mobile and desktop experiences are both usable.
13. Existing approved functionality and data-integrity requirements remain intact.

**Most important principle: Do not make the user interpret the dashboard. Make the dashboard explain the business to the user.**

First inspect the existing implementation and identify the changes required. Then proceed according to the established approval workflow. Do not push anything without my explicit approval.</WritingBlock>

---

### My final design recommendation

I would aim for this overall structure:

<box border radius="xl" padding={3} gap={3}>
  <box gap={1}>
    <badge color="info">01 · First impression</badge>
    **Company name + reporting period**

    <text color="secondary" size="xs">Uploaded filename and financial unit selector</text>
  </box>
  <divider color="subtle"/>
  <box gap={1}>
    <badge color="success">02 · Main story</badge>
    **What happened to this company?**

    <text color="secondary" size="xs">A short chronological narrative explaining growth, losses, major events and current position.</text>
  </box>
  <divider color="subtle"/>
  <box gap={1}>
    <badge color="info">03 · Financial performance</badge>
    **Revenue and profit**

    <grid columns={2} gap={2}>
      <grid-item>
        <box background="surface-secondary" radius="md" padding={2}>
          <text color="secondary" size="xs">Revenue</text>
          **₹11.25 Cr**
          <text color="secondary" size="xs">Latest reported year</text>
        </box>
      </grid-item>
      <grid-item>
        <box background="surface-secondary" radius="md" padding={2}>
          <text color="secondary" size="xs">Profit</text>
          **₹1.02 Cr**
          <text color="secondary" size="xs">Latest reported year</text>
        </box>
      </grid-item>
    </grid>
    <text color="secondary" size="xs">Revenue and profit/loss charts presented together.</text>
  </box>
  <divider color="subtle"/>
  <box gap={1}>
    <badge color="info">04 · Company journey</badge>
    **Important events over the years**

    <text color="secondary" size="xs">A compact chronological timeline of incorporation, financial changes, directors, loans and other filings.</text>
  </box>
  <divider color="subtle"/>
  <box gap={1}>
    <badge color="warning">05 · Things to check</badge>
    **Important issues**

    <text color="secondary" size="xs">Short explanations of missing records, unusual figures and other concerns. Click to see details.</text>
  </box>
</box>

This is the direction I recommend: **a story first, financial evidence second, supporting details third.** The business owner should never feel as though they are reading a technical audit report.

---


*Exported with [AI Chat Archive](https://aichatarchive.app) · Save your Claude & ChatGPT chats*
