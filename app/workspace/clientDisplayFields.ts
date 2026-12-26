export const clientDisplayOptions = [
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'activeProjects', label: 'Active projects' },
  { value: 'updated', label: 'Updated' },
] as const;

const allClientFields = () => clientDisplayOptions.map(({ value }) => value);
const isClientField = (field: string) =>
  clientDisplayOptions.some(({ value }) => value === field);

/** Read only clientFields; repeated parameters or invalid selections fail safe. */
export function parseClientFields(params: { getAll(name: string): string[] }): string[] {
  const values = params.getAll('clientFields');
  if (values.length !== 1) return allClientFields();
  if (values[0] === 'none') return [];
  const fields = values[0].split(',');
  if (fields.some((field) => !isClientField(field)) || new Set(fields).size !== fields.length) {
    return allClientFields();
  }
  return allClientFields().filter((field) => fields.includes(field));
}

/** An empty result means remove clientFields from the URL (the default is all). */
export function serializeClientFields(fields: readonly string[]): string {
  if (fields.some((field) => !isClientField(field)) || new Set(fields).size !== fields.length) {
    return '';
  }
  if (fields.length === 0) return 'none';
  if (fields.length === clientDisplayOptions.length) return '';
  return allClientFields().filter((field) => fields.includes(field)).join(',');
}
