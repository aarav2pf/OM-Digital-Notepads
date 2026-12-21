export const REQUIRED_NOTEPAD_FIELDS = [
  ['college_name', 'College Name'],
  ['event_name', 'Event'],
  ['team_name', 'Team Name'],
  ['team_leader_name', 'Team Leader Name'],
  ['team_leader_contact', 'Team Leader Contact'],
  ['oc_poc', 'OC POC'],
  ['oc_poc_contact', 'OC POC Contact'],
  ['notepad_filled_by', 'Notepad Filled By'],
];

export const NOTEPAD_FILLED_BY_NAMES = [
  'Aadya', 'Aaron', 'Aditi', 'Aheli', 'Anushka', 'Anvita', 'Arnav', 'Ashmi',
  'Bhavana', 'Bhavya', 'Bhuvi', 'Harsh', 'Kriday', 'Kushang', 'Usaid', 'Niya',
  'Pankhudi', 'Pavvit', 'Prathmesh', 'Rashi', 'Rishitha', 'Roan', 'Ryan',
  'Sanchita', 'Shikha', 'Smriti', 'Turvi', 'Tushar', 'Vamini', 'Vanya',
];

export function getMissingNotepadFields(notepad, allowedNames = []) {
  const missing = REQUIRED_NOTEPAD_FIELDS
    .filter(([field]) => !String(notepad?.[field] ?? '').trim())
    .map(([, label]) => label);

  if (
    notepad?.notepad_filled_by &&
    !allowedNames.includes(notepad.notepad_filled_by)
  ) {
    missing.push('select a name from the Notepad Filled By dropdown');
  }

  return missing;
}
