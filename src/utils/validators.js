// Each validator returns an object like { title: 'Title is required' }.
// An empty object means "everything is valid".

export function validateActivity(draft) {
  const errors = {};
  if (!draft.title.trim()) {
    errors.title = 'Title is required.';
  } else if (draft.title.length > 80) {
    errors.title = 'Title must be 80 characters or less.';
  }

  const duration = Number(draft.duration);
  if (!Number.isInteger(duration) || duration < 0 || duration > 1440) {
    errors.duration = 'Duration must be a whole number between 0 and 1440 minutes.';
  }

  const cost = Number(draft.cost);
  if (Number.isNaN(cost) || cost < 0) {
    errors.cost = 'Cost must be 0 or more.';
  }
  return errors;
}

export function validateName(value) {
  if (!value.trim()) return 'This field cannot be empty.';
  if (value.length > 60) return 'Please use 60 characters or less.';
  return '';
}

export function validateBudget(value) {
  const number = Number(value);
  if (value.trim() === '' || Number.isNaN(number) || number < 0) {
    return 'Enter a number that is 0 or more.';
  }
  return '';
}
