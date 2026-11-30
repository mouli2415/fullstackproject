export type EligibilityStatus = "eligible" | "not_eligible" | "unverified";

export type EligibilityResult = {
  status: EligibilityStatus;
  eligible: boolean;
  reasons: string[];
};

export function checkEligibility(
  student: {
    cgpa: number | null;
    tenthPercent?: number | null;
    twelfthPercent?: number | null;
    activeBacklogs: number | null;
    academicVerified: boolean;
    branch?: string | null;
    graduationYear?: number | null;
  },
  drive: {
    minCgpa: number;
    maxActiveBacklogs: number;
    minTenthPercent?: number | null;
    minTwelfthPercent?: number | null;
    eligibleBranches?: string[];
    eligibleGradYears?: number[];
  }
): EligibilityResult {
  if (
    !student.academicVerified ||
    student.cgpa === null ||
    student.activeBacklogs === null
  ) {
    return {
      status: "unverified",
      eligible: false,
      reasons: [
        "Your CGPA and backlog details have not been verified by the placement cell yet",
      ],
    };
  }

  const reasons: string[] = [];

  if (student.cgpa < drive.minCgpa) {
    reasons.push(
      `CGPA is ${student.cgpa.toFixed(2)}, but minimum required is ${drive.minCgpa}`
    );
  }

  if (student.activeBacklogs > drive.maxActiveBacklogs) {
    reasons.push(
      `Active backlogs are ${student.activeBacklogs}, but maximum allowed is ${drive.maxActiveBacklogs}`
    );
  }

  if (drive.minTenthPercent && student.tenthPercent !== undefined && student.tenthPercent !== null) {
    if (student.tenthPercent < drive.minTenthPercent) {
      reasons.push(
        `10th percentage is ${student.tenthPercent}%, but minimum required is ${drive.minTenthPercent}%`
      );
    }
  }

  if (drive.minTwelfthPercent && student.twelfthPercent !== undefined && student.twelfthPercent !== null) {
    if (student.twelfthPercent < drive.minTwelfthPercent) {
      reasons.push(
        `12th percentage is ${student.twelfthPercent}%, but minimum required is ${drive.minTwelfthPercent}%`
      );
    }
  }

  if (drive.eligibleBranches && drive.eligibleBranches.length > 0 && student.branch) {
    if (!drive.eligibleBranches.includes(student.branch)) {
      reasons.push(
        `Branch "${student.branch}" is not eligible. Eligible branches: ${drive.eligibleBranches.join(", ")}`
      );
    }
  }

  if (drive.eligibleGradYears && drive.eligibleGradYears.length > 0 && student.graduationYear) {
    if (!drive.eligibleGradYears.includes(student.graduationYear)) {
      reasons.push(
        `Graduation year ${student.graduationYear} is not eligible. Eligible years: ${drive.eligibleGradYears.join(", ")}`
      );
    }
  }

  const eligible = reasons.length === 0;
  return {
    status: eligible ? "eligible" : "not_eligible",
    eligible,
    reasons,
  };
}
