const my_name = "YOUR_FULL_NAME_AS_PER_NEO_PAT";
const my_reg_number = "YOUR_REG_NO"; 
const my_neo_id = "YOUR_NEO_ID";  



function myFunction() {
  const now = new Date();
  Logger.log(now);
  Logger.log("Checking in last 30 minutes");
  const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000);
  Logger.log(thirtyMinutesAgo);

  const query = '(from:"placement@vitap.ac.in"  OR from:"PAT VIT-AP" OR to:"students.cdc2026@vitap.ac.in" OR to:"Helpdesk CDC via 2026 CDC") is:unread';

  const threads = GmailApp.search(query);
  const recentThreads = threads.filter(thread => thread.getLastMessageDate() >= thirtyMinutesAgo);

  if (recentThreads.length === 0) return;
  Logger.log(recentThreads);

  const createdEvents = new Set();
  const processedMessages = new Set();

  for (let thread of recentThreads) {

    const messages = thread.getMessages();
    for (let msg of messages) {

      if (processedMessages.has(msg.getId())) continue;
      processedMessages.add(msg.getId());

      const subject = msg.getSubject();

      const keywords = ["talk", "ppt", "online test", "test", "process", "online", "assessment", "exam"];
      if (!keywords.some(k => subject.toLowerCase().includes(k))) {
        Logger.log("No test");
        continue;
      }

      const attachments = msg.getAttachments();
      for (let attachment of attachments) {
        if (attachment.getContentType().includes("sheet") || attachment.getName().match(/\.(xlsx|xls)$/)) {
          const blob = attachment.copyBlob();

          const fileMetadata = {
            'name': attachment.getName().replace(/\.(xlsx|xls)$/, ''),
            'mimeType': 'application/vnd.google-apps.spreadsheet'
          };

          const file = Drive.Files.create(fileMetadata, blob);
          Logger.log("Adding candidates list into drive");

          const sheetfile = SpreadsheetApp.openById(file.id);

          let found = false;

          for (let sheet of sheetfile.getSheets()) {
            const data = sheet.getDataRange().getValues();
            for (let row of data) {
              const lowerRow = row.join(' ').toLowerCase();
              if (
                lowerRow.includes(my_name.toLowerCase()) ||
                lowerRow.includes(my_reg_number.toLowerCase()) ||
                lowerRow.includes(my_neo_id.toLowerCase()) 
              ) {
                found = true;
                break;
              }
            }
            if (found) break;
          }

          Logger.log("Deleting candidates list from drive");
          DriveApp.getFileById(file.id).setTrashed(true);

          if (found) {

            const basicEventKey = `${subject}`;
            if (createdEvents.has(basicEventKey)) {
              Logger.log("Event already created, skipping duplicate - no extraction needed");
              continue;
            }

            let venue = "";
            if (msg.getSubject().toLowerCase().includes("own location")) {
              venue = "Own Location";
            } else venue = extractvenue(attachments) || "TBD";

            let start = extractDateTimeFromText(msg.getSubject() + msg.getPlainBody());

            if (!start) {
              Logger.log("No date found, using tomorrow 10:00 AM as default");
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              tomorrow.setHours(10, 0, 0, 0);
              start = tomorrow;
            }
            Logger.log(start);

            const end = new Date(start.getTime() + 60 * 60 * 1000);

            const eventKey = `${msg.getSubject()}-${start.getTime()}`;
            if (createdEvents.has(eventKey)) {
              Logger.log("Event already created, skipping duplicate");
              continue;
            }

            try {
              CalendarApp.createEvent(
                msg.getSubject(),
                start,
                end,
                {
                  location: `${venue}`,
                  description: `
            📍 Venue: ${venue}
            ⏱️ Duration: ${Math.round((end.getTime() - start.getTime()) / (1000 * 60))} minutes

            📧 Original Email: ${msg.getThread().getPermalink()}

            💡 Remember: Bring ID card & arrive 15 mins early!
              `,
                  reminders: {
                    useDefault: false,
                    overrides: [
                      {method: 'popup', minutes: 120 },
                      { method: 'popup', minutes: 60 },
                      { method: 'popup', minutes: 30 }
                    ]
                  }
                }
              );
              createdEvents.add(eventKey);

              if (venue === "TBD") Logger.log("Created calendar event with TBD");
              else Logger.log("Created calendar event with location");

            } catch (error) {
              Logger.log("Error creating calendar event " + error.toString());
            }
          }
        }
      }
    }
  }

  createdEvents.clear();
  processedMessages.clear();
  Logger.log("Cleared event tracking set for memory efficiency");
}


function create_calender() {}


function extractDateTimeFromText(text) {
  try {
    Logger.log(`Extracting date/time from: ${text}`);

    const extractedDate = extractDate(text);
    const extractedTime = extractTime(text);

    if (extractedDate && extractedTime) {
      const datetimestr = `${extractedDate} ${extractedTime}`;
      return new Date(datetimestr);
    }

    if (extractedDate && !extractedTime) {
      const datetimestr = `${extractedDate} 10:00 AM`;
      return new Date(datetimestr);
    }

    return null;
  } catch (error) {
    Logger.log("Error parsing Date/Time " + error.toString());
    return null;
  }
}

function extractDate(text) {
  try {
    let monthMap = {
      'jan': 'January', 'feb': 'February', 'mar': 'March', 'apr': 'April',
      'may': 'May', 'jun': 'June', 'jul': 'July', 'aug': 'August',
      'sep': 'September', 'oct': 'October', 'nov': 'November', 'dec': 'December'
    };
    Logger.log("extracting Date from text");

    const patterns = [
      /on\s+(\d{1,2})\.(\d{1,2})\.(\d{4})/i,
      /on\s+(\d{1,2})(?:st|nd|rd|th)?\s+(\w+)\s+(\d{4})/i,
      /on\s+(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3})\s+(\d{4})/i,
      /on\s+(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/i,
    ];

    for (let i = 0; i < patterns.length; i++) {
      let match = text.match(patterns[i]);
      if (match) {
        let date, month, year, formattedDate;

        if (i == 0 || i == 3) {
          date = match[1];
          month = match[2];
          year = match[3];
          formattedDate = `${month} ${date} ${year}`;
        } else if (i == 1) {
          date = match[1];
          month = match[2];
          year = match[3];
          formattedDate = `${month} ${date} ${year}`;
        } else if (i == 2) {
          date = match[1];
          const short = match[2];
          year = match[3];

          const fullmonth = monthMap[short.toLowerCase()];
          if (!fullmonth) continue;
          formattedDate = `${fullmonth} ${date} ${year}`;
        }
        Logger.log("Extracted Date:" + formattedDate);
        return formattedDate;
      }
    }

    return null;
  } catch (error) {
    Logger.log("Error extracting date");
    return null;
  }
}

function extractTime(text) {
  try {
    Logger.log(`Extracting time from: ${text}`);

    const timePattern = /(?:by\s+)?(\d{1,2})[:.](\d{2})\s*([ap]m)/i;

    const match = text.match(timePattern);

    if (match) {
      const hour = match[1];
      const minute = match[2];
      const ampm = match[3].toUpperCase();
      const time = `${hour}:${minute} ${ampm}`;
      Logger.log("Found time: " + time);
      return time;
    }

    return null;
  } catch (error) {
    Logger.log("Error extracting time: " + error.toString());
    return null;
  }
}

function extractvenue(attachments) {
  try {
    Logger.log("Processing venue list");
    let extractedVenue = null;

    for (let attachment of attachments) {
      const fileName = attachment.getName();
      if (fileName.toLowerCase().includes('venue')) {
        Logger.log('Found venues list');
        extractedVenue = extractfromlist(attachment, my_name, my_reg_number, my_neo_id);
        if (extractedVenue) {
          Logger.log("found venue in venues list");
          return extractedVenue;
        }
      }

      Logger.log("checking other attachments");
      extractedVenue = extractfromlist(attachment, my_name, my_reg_number, my_neo_id);
      if (extractedVenue) {
        Logger.log("found venue in list");
        return extractedVenue;
      }
    }

    return null;
  } catch (error) {
    Logger.log("Error in venue");
    return null;
  }
}

function extractfromlist(attachment, name, reg, neo) {
  let tempFile = null;
  try {
    const blob = attachment.copyBlob();

    const fileResource = {
      title: attachment.getName(),
      mimeType: MimeType.GOOGLE_SHEETS
    };
    tempFile = Drive.Files.create(fileResource, blob, { convert: true });

    const sheetfile = SpreadsheetApp.openById(tempFile.id);
    const data = sheetfile.getDataRange().getValues();

    const venueIndex = data[0].findIndex(h => h.toString().toLowerCase().includes("venue"));
    if (venueIndex === -1) return null;

    for (let i = 1; i < data.length; i++) {
      const row = data[i].join(' ').toLowerCase();

      if (
        row.includes(name.toLowerCase()) ||
        row.includes(reg.toLowerCase()) ||
        row.includes(neo.toLowerCase())        // <-- NEO ID MATCH
      ) {
        Logger.log(data[i][venueIndex]);
        return data[i][venueIndex];
      }
    }
    return null;

  } catch (error) {
    Logger.log("Error in extractfromlist: " + error.toString());
    return null;
  } finally {
    if (tempFile) {
      try {
        Logger.log("deleting venues list from drive");
        DriveApp.getFileById(tempFile.id).setTrashed(true);
      } catch (e) {
        Logger.log("Error deleting temp file: " + e.toString());
      }
    }
  }
}
