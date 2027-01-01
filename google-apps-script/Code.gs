// Run setup() ONCE. It creates both forms, the spreadsheet and the triggers.
const COMMON = [['name','Your name',1], ['mobile','Mobile number (10 digits)',1]];
const HOME = [['propertyType','Property type',1,['Residential','Commercial','Plot','Land']]];
const FORMS = {
  Owner: COMMON.concat(HOME, [['transactionType','For',1,['Sale','Rent']], ['location','Location',1], ['address','Address'], ['bhk','BHK'], ['carpetArea','Carpet area (sq ft)'], ['floor','Floor'], ['furnishing','Furnishing',0,['Unfurnished','Semi','Furnished']], ['price','Expected price or monthly rent (numbers only)',1], ['deposit','Deposit (numbers only)'], ['parking','Parking',0,['No','Yes']], ['possession','Possession',0,['Ready','Under construction']], ['description','Additional details']]),
  Tenant: COMMON.concat([['location','Preferred location',1]], HOME, [['bhk','BHK'], ['minBudget','Minimum monthly budget (numbers only)'], ['maxBudget','Maximum monthly budget (numbers only)',1], ['minArea','Minimum carpet area (sq ft)'], ['furnishing','Furnishing',0,['Any','Unfurnished','Semi','Furnished']], ['parking','Parking needed',0,['No','Yes']], ['possession','Possession',0,['Any','Ready','Under construction']], ['notes','Additional requirements']])
};

function setup() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('sheet')) throw new Error('Already set up');
  const ss = SpreadsheetApp.create('Broker Assistant Responses');
  props.setProperty('sheet', ss.getId());
  Object.keys(FORMS).forEach(function (type) {
    const form = FormApp.create(type + ' details form');
    form.setDescription('Your details are used only to help with your property requirement.');
    FORMS[type].forEach(function (f) {
      const item = f[3] ? form.addListItem().setChoiceValues(f[3]) : form.addTextItem();
      item.setTitle(f[1]).setRequired(!!f[2]);
      if (f[0] === 'mobile') item.setValidation(FormApp.createTextValidation().requireTextMatchesPattern('[6-9][0-9]{9}').setHelpText('Enter 10 digits').build());
    });
    if (form.setPublished) form.setPublished(true);
    form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    ss.insertSheet(type + 'Import');
    props.setProperty(type, form.getId());
    ScriptApp.newTrigger('sync').forForm(form).onFormSubmit().create();
    console.log(type + ' form link: ' + form.getPublishedUrl());
    console.log(type + ' form edit link: ' + form.getEditUrl());
  });
  console.log('Spreadsheet ID: ' + ss.getId());
}

// Rewrites the import tabs from the forms, so a missed trigger is repaired next time.
function sync() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  const props = PropertiesService.getScriptProperties();
  const ss = SpreadsheetApp.openById(props.getProperty('sheet'));
  Object.keys(FORMS).forEach(function (type) {
    const keys = {};
    FORMS[type].forEach(function (f) { keys[f[1]] = f[0]; });
    const rows = FormApp.openById(props.getProperty(type)).getResponses().map(function (r) {
      const data = {};
      r.getItemResponses().forEach(function (a) {
        const item = a.getItem();
        if (item.getType() === FormApp.ItemType.FILE_UPLOAD) data.photoLinks = [].concat(a.getResponse()).map(function (id) { return 'https://drive.google.com/open?id=' + id; }).join(' ');
        else data[keys[item.getTitle()] || item.getTitle()] = a.getResponse();
      });
      return [r.getId(), r.getTimestamp().toISOString(), JSON.stringify(data)];
    });
    const sheet = ss.getSheetByName(type + 'Import');
    sheet.clearContents().appendRow(['responseId', 'submittedAt', 'data']);
    if (rows.length) sheet.getRange(2, 1, rows.length, 3).setValues(rows);
  });
  lock.releaseLock();
}
