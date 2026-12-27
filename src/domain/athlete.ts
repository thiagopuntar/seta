export interface Athlete {
  id: string;
  name: string;
  comments: string;
}

export function filterAthletesByName(athletes: Athlete[], expression: string): Athlete[] {
  const matcher = new RegExp(expression, "iu");
  return athletes.filter((athlete) => matcher.test(athlete.name));
}
