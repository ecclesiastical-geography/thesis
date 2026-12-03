/**
 * Thesis log: creates one Google Form and the Google Sheet it feeds.
 *
 * How to run it:
 *   1. Go to https://script.google.com and click "New project".
 *   2. Delete the sample code, paste this whole file in, and click Save.
 *   3. Choose the function "createThesisLog" in the toolbar and click Run.
 *   4. Approve the permissions Google asks for (it only creates a Form and a Sheet in your Drive).
 *   5. Open "Execution log": it prints the links to your new Form and Sheet.
 *
 * Do not rename the questions afterwards: the website widgets read the Sheet by these exact titles.
 * You can add choices to the dropdowns (layers, sections, statuses) at any time.
 */

var SECTIONS = [
  'Thesis outline',
  'Introduction',
  'Information science and ontology background',
  'Upper-level ontology of ecclesiastical geography',
  'Canon law definitions and jurisdictional data',
  'Statehood and sovereignty',
  'Holy See statistics and geopolitical entities',
  'Related work: CDCF, Ontokit, Catholic semantic canon',
  'Conclusion',
  'Doctoral literature review'
];

var STATUSES = [
  'Not started',
  'Drafting',
  'Sent to Sr Helen',
  'Reviewed by Sr Helen',
  'Returned with comments',
  'Comments addressed',
  'Additional expert input needed',
  'Final'
];

var LAYERS = [
  'Courses',
  'Thesis milestones',
  'Meetings',
  'Agreements and data',
  'Conferences',
  'Deadlines',
  'Achievements',
  'Doctorate'
];

var RESOURCE_TYPES = [
  'Book', 'Journal article', 'Book chapter', 'Report', 'Web page',
  'Dataset', 'Presentation', 'Unpublished document', 'Church document', 'Thesis'
];

function createThesisLog() {
  var form = FormApp.create('Thesis log');
  form.setDescription('Add anything to the thesis website: a timeline event, a writing update, a research or AI-use log entry, a library item, or meeting notes. Keep this link to yourself: whatever is submitted appears on the public widgets.');
  form.setCollectEmail(false);
  form.setProgressBar(false);
  form.setConfirmationMessage('Saved. It appears on the website within about five minutes.');

  // Page 1: common fields
  var typeItem = form.addMultipleChoiceItem().setTitle('Entry type').setRequired(true);
  form.addTextItem().setTitle('Title').setRequired(true);
  form.addDateItem().setTitle('Date').setHelpText('Start date, or the day it happened.').setRequired(true);
  form.addParagraphTextItem().setTitle('Notes');
  form.addTextItem().setTitle('Link').setHelpText('Google Doc, PDF, Drive file or web page (optional).');

  // Page 2: timeline
  var pTimeline = form.addPageBreakItem().setTitle('Timeline event');
  form.addDateItem().setTitle('End date').setHelpText('Leave empty for a one-day milestone.');
  form.addListItem().setTitle('Timeline layer').setChoiceValues(LAYERS).setRequired(true);

  // Page 3: writing
  var pWriting = form.addPageBreakItem().setTitle('Writing update');
  form.addListItem().setTitle('Thesis section').setChoiceValues(SECTIONS).setRequired(true);
  form.addListItem().setTitle('Status').setChoiceValues(STATUSES).setRequired(true);
  form.addTextItem().setTitle('Version').setHelpText('For example v3 or 2026-12-03.');
  form.addTextItem().setTitle('Thumbnail image link').setHelpText('Optional: a public image link to show on the card.');

  // Page 4: research log
  var pResearch = form.addPageBreakItem().setTitle('Research log');
  form.addTextItem().setTitle('Focus').setHelpText('What you read or worked on, e.g. Barry Smith on BFO, 1917 Code.');

  // Page 5: AI use
  var pAI = form.addPageBreakItem().setTitle('AI-use log');
  form.addTextItem().setTitle('AI tool').setRequired(true);
  form.addParagraphTextItem().setTitle('What I used it for').setRequired(true);
  form.addParagraphTextItem().setTitle('How I checked the output');

  // Page 6: library
  var pLibrary = form.addPageBreakItem().setTitle('Library item').setHelpText('Use Title for the work\'s title and Link for the PDF or web address.');
  form.addTextItem().setTitle('Authors').setHelpText('Last, F. M.; Last, F. M. (or an organization name)');
  form.addTextItem().setTitle('Year').setHelpText('Leave empty for n.d.');
  form.addListItem().setTitle('Resource type').setChoiceValues(RESOURCE_TYPES).setRequired(true);
  form.addTextItem().setTitle('Journal, publisher or website');
  form.addTextItem().setTitle('Volume, issue and pages').setHelpText('For example 12(3), 45-67');
  form.addTextItem().setTitle('DOI');
  form.addTextItem().setTitle('Description in brackets').setHelpText('Optional APA description, e.g. Private proposal document');
  form.addCheckboxItem().setTitle('Ties into thesis sections').setChoiceValues(SECTIONS);
  form.addParagraphTextItem().setTitle('How it ties in');

  // Page 7: meeting
  var pMeeting = form.addPageBreakItem().setTitle('Meeting note');
  form.addTextItem().setTitle('Attendees');
  form.addParagraphTextItem().setTitle('Decisions');
  form.addParagraphTextItem().setTitle('Next steps');

  // After each type page, submit instead of continuing to the next page.
  pWriting.setGoToPage(FormApp.PageNavigationType.SUBMIT);
  pResearch.setGoToPage(FormApp.PageNavigationType.SUBMIT);
  pAI.setGoToPage(FormApp.PageNavigationType.SUBMIT);
  pLibrary.setGoToPage(FormApp.PageNavigationType.SUBMIT);
  pMeeting.setGoToPage(FormApp.PageNavigationType.SUBMIT);

  typeItem.setChoices([
    typeItem.createChoice('Timeline event', pTimeline),
    typeItem.createChoice('Writing update', pWriting),
    typeItem.createChoice('Research log', pResearch),
    typeItem.createChoice('AI-use log', pAI),
    typeItem.createChoice('Library item', pLibrary),
    typeItem.createChoice('Meeting note', pMeeting),
    typeItem.createChoice('Other', FormApp.PageNavigationType.SUBMIT)
  ]);

  var ss = SpreadsheetApp.create('Thesis log (responses)');
  ss.setSpreadsheetLocale('en_US');
  PropertiesService.getScriptProperties().setProperty('SHEET_ID', ss.getId());
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log('Form (to fill in): ' + form.getPublishedUrl());
  Logger.log('Form (to edit): ' + form.getEditUrl());
  Logger.log('Sheet: ' + ss.getUrl());
  Logger.log('Next: in the Sheet, File > Share > Publish to web, choose the "Form Responses 1" tab and "Comma-separated values (.csv)", click Publish, and send the link to Claude.');
}


/* ------------------------------------------------------------------
 * Optional: Google Calendar on the timeline.
 *
 * Copies only the events you choose into a "Calendar" tab of the Thesis log Sheet:
 *   - every event on a calendar named "Thesis" (create one in Google Calendar if you like), and
 *   - any event on your main calendar with #thesis in its title or description.
 * Only the title, dates, location and timeline layer are copied, never the description.
 * Put "Layer: Conferences" (or another layer name) in an event's description to choose its layer;
 * otherwise it goes on the Meetings layer.
 *
 * Run installCalendarSync once (in this same script project, after createThesisLog).
 * It syncs now and then every morning. Then publish the "Calendar" tab to the web as CSV
 * and send that link to Claude.
 * ------------------------------------------------------------------ */
var LAYER_NAMES = LAYERS.concat(['Talks and events']);

function syncCalendar() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) throw new Error('Run createThesisLog first, in this same script project.');
  var ss = SpreadsheetApp.openById(id);
  var sh = ss.getSheetByName('Calendar') || ss.insertSheet('Calendar');
  var start = new Date(2026, 0, 1), end = new Date(2031, 11, 31);
  var events = [];
  CalendarApp.getCalendarsByName('Thesis').forEach(function (cal) { events = events.concat(cal.getEvents(start, end)); });
  CalendarApp.getDefaultCalendar().getEvents(start, end, { search: '#thesis' }).forEach(function (ev) { events.push(ev); });
  var seen = {}, tz = Session.getScriptTimeZone();
  var rows = [['Entry type', 'Title', 'Date', 'End date', 'Timeline layer', 'Notes', 'Link']];
  events.forEach(function (ev) {
    var key = ev.getId() + ev.getStartTime().getTime();
    if (seen[key]) return; seen[key] = 1;
    var desc = ev.getDescription() || '';
    var m = desc.match(/Layer:\s*([^\n<]+)/i);
    var layer = m && LAYER_NAMES.indexOf(m[1].trim()) !== -1 ? m[1].trim() : 'Meetings';
    var s = ev.isAllDayEvent() ? ev.getAllDayStartDate() : ev.getStartTime();
    var e = ev.isAllDayEvent() ? new Date(ev.getAllDayEndDate().getTime() - 864e5) : ev.getEndTime();
    var sd = Utilities.formatDate(s, tz, 'yyyy-MM-dd'), ed = Utilities.formatDate(e, tz, 'yyyy-MM-dd');
    rows.push(['Timeline event', ev.getTitle().replace(/#thesis/gi, '').trim(), sd, ed === sd ? '' : ed, layer, ev.getLocation() || '', '']);
  });
  sh.clearContents();
  sh.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
}

function installCalendarSync() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'syncCalendar') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('syncCalendar').timeBased().everyDays(1).atHour(6).create();
  syncCalendar();
  Logger.log('Calendar sync installed. Now publish the "Calendar" tab as CSV (File > Share > Publish to web) and send the link to Claude.');
}
