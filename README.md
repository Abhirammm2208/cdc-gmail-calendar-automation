# CDC Gmail Calendar Automation

Apps Script to watch CDC/PAT inbox for assessment emails, verify your details in attached candidate lists, and auto-create Google Calendar events with reminders.

## Project Structure
- src/cdc-gmail-calendar-automation.gs — main Apps Script logic
- README.md — project notes
- .gitignore — ignores local/editor artifacts

## Setup
1) Open Apps Script and paste the code from src/cdc-gmail-calendar-automation.gs.
2) Replace placeholders at the top with your details:
   - my_name
   - my_reg_number
   - my_neo_id
3) Enable advanced services and scopes as needed:
   - Drive API (Drive.Files)
   - Gmail, Calendar, Spreadsheet services are built-in.
4) Add a time-based trigger (e.g., every 10–15 minutes) to run myFunction.
5) Test with a sample email containing an attachment list to confirm event creation.

## Notes
- The script filters unread threads in the last 30 minutes; adjust the query if required.
- Temporary files created from attachments are trashed after processing.
- Events default to 1-hour duration and set custom popup reminders.
# cdc-gmail-calendar-automation
