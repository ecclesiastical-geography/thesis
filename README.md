# Ecclesiastical geography thesis widgets

Interactive pieces embedded in the Google Sites thesis website.

- `timeline.html`: zoomable, layered research timeline (with upcoming deadlines)
- `writing.html`: writing tracker; `writing.html?view=advisor` is the read-only advisor view
- `log.html`: research log, AI-use log, meeting notes
- `bibliography.html`: APA 7 library tied to thesis sections, with BibTeX and RIS export

Data: `data/seed.json` (starting entries) plus the Thesis log Google Sheet, published as CSV and set in `assets/config.js`.
`setup/create-form.gs` creates the Google Form and Sheet.
