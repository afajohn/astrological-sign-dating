export const calculateAge = (birthDate: string | null): number | null => {
  if (!birthDate) return null;
  const today = new Date();
  const birth = new Date(birthDate);
  if (isNaN(birth.getTime())) return null;
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
};

export const formatName = (firstName: string | null, lastName: string | null): string => {
  const first = firstName?.trim() || '';
  const last = lastName?.trim() || '';
  if (!first) return 'Anonymous';
  if (!last) return first;
  return `${first} ${last.charAt(0).toUpperCase()}.`;
};

