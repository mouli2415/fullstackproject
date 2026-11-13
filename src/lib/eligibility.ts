export type EligibilityResult = {
  eligible: boolean;
  reasons: string[];
};

export function checkEligibility(
  student: { cgpa: number; activeBacklogs: number },
  drive: { minCgpa: number; maxActiveBacklogs: number }
): EligibilityResult {
  const reasons: string[] = [];

  if (student.cgpa < drive.minCgpa) {
    reasons.push(
      `CGPA is ${student.cgpa}, but minimum required is ${drive.minCgpa}`
    );
  }

  if (student.activeBacklogs > drive.maxActiveBacklogs) {
    reasons.push(
      `Active backlogs are ${student.activeBacklogs}, but maximum allowed is ${drive.maxActiveBacklogs}`
    );
  }

  return { eligible: reasons.length === 0, reasons };
}