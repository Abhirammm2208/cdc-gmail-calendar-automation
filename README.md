<!-- Keep this README minimal and accurate for Apps Script import -->
# CDC Gmail Calendar Automation

Apps Script that watches CDC/PAT inboxes for assessment emails, checks attached candidate lists for your details, and auto-creates Google Calendar events with reminders.

## Project Structure
- src/cdc-gmail-calendar-automation.js — main Apps Script logic
- README.md — project notes
- .gitignore — ignores local/editor artifacts

## Setup
1) In Apps Script, paste code from src/cdc-gmail-calendar-automation.js.
2) Fill your details at the top:
   - my_name
   - my_reg_number
   - my_neo_id
3) Enable required services/scopes:
   - Drive API (Advanced Google Services: Drive.Files)
   - Gmail, Calendar, Spreadsheet (built-in)
4) Add a time-based trigger (e.g., every 10–15 minutes) to run myFunction.
5) Send a test email with a candidate-list attachment to verify event creation.

## Notes
- Filters unread threads from the last 30 minutes; adjust query if needed.
- Temporary files created from attachments are trashed after processing.
- Events default to 1-hour duration with custom popup reminders.
