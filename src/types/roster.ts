// Duty Roster Types

export type ShiftType = "MORNING" | "AFTERNOON" | "EVENING" | "NIGHT" | "GRAVEYARD";

export type RosterStatus = "SCHEDULED" | "CONFIRMED" | "SWAP_REQUESTED" | "SWAPPED" | "CANCELLED";

export type ShiftSwapStatus = "PENDING" | "APPROVED" | "REJECTED" | "EXPIRED";

export type RosterRuleType =
  | "MAX_CONSECUTIVE_NIGHTS"
  | "MIN_DAYS_OFF"
  | "MAX_SHIFTS_PER_WEEK"
  | "MAX_HOURS_PER_WEEK"
  | "MIN_HOURS_BETWEEN_SHIFTS";

export interface DutyRoster {
  id: string;
  organizationId: string;
  userId: string;
  shiftId: string;
  date: string;
  shiftType: ShiftType;
  startDateTime: string;
  endDateTime: string;
  status: RosterStatus;
  assignedBy: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  employee?: {
    name: string;
    jobTitle: string;
    departmentId: string;
  };
  shift?: {
    name: string;
  };
  swapRequests?: ShiftSwapRequest[];
}

export interface ShiftSwapRequest {
  id: string;
  organizationId: string;
  requesterId: string;
  requesterRosterId: string;
  targetId?: string;
  targetRosterId?: string;
  reason?: string;
  status: ShiftSwapStatus;
  approvedBy?: string;
  approvedAt?: string;
  rejectedReason?: string;
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
  requesterRoster?: DutyRoster;
}

export interface RosterRule {
  id: string;
  organizationId: string;
  name: string;
  ruleType: RosterRuleType;
  ruleValue: Record<string, any>;
  isActive: boolean;
  appliesTo?: Record<string, any>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRosterInput {
  userId: string;
  shiftId: string;
  date: string;
  shiftType: ShiftType;
  startDateTime: string;
  endDateTime: string;
  notes?: string;
}

export interface BulkCreateRosterInput {
  userId: string;
  shiftId: string;
  startDate: string;
  endDate: string;
  shiftType: ShiftType;
  notes?: string;
  skipWeekends?: boolean;
}

export interface CreateRosterRuleInput {
  name: string;
  ruleType: RosterRuleType;
  ruleValue: Record<string, any>;
  appliesTo?: Record<string, any>;
  isActive?: boolean;
}

export interface CreateShiftSwapInput {
  requesterRosterId: string;
  targetId?: string;
  reason?: string;
}

export interface ShiftSlotConfig {
  shiftId: string;
  shiftType: ShiftType;
  defaultStaffCount: number;
}

export interface SpecialDayOverride {
  date: string;
  overrides: Array<{ shiftType: ShiftType; staffCount: number }>;
}

export interface RotationPhase {
  shiftType: ShiftType;
  daysOn: number;
}

export interface InitialAssignment {
  userId: string;
  shiftType: ShiftType;
  daysRemaining: number;
}

export interface AutoGenerateRosterInput {
  month: number;
  year: number;
  shiftSlots: ShiftSlotConfig[];
  specialDays?: SpecialDayOverride[];
  rotationRules: {
    cycle: RotationPhase[];
    restDaysAfterCycle?: number;
    respectApprovedLeaves?: boolean;
  };
  initialAssignments?: InitialAssignment[];
  employeeUserIds?: string[];
  departmentId?: string;
  dryRun?: boolean;
  overwriteExisting?: boolean;
  notes?: string;
}

export interface AutoGenerateResult {
  availableStaffCount: number;
  totalEmployees: number;
  onLeaveCount: number;
  dailySummary: Array<{
    date: string;
    shifts: Array<{
      shiftType: ShiftType;
      shiftId: string;
      required: number;
      assigned: number;
      gap: number;
    }>;
  }>;
  assignments: Array<{
    userId: string;
    shiftId: string;
    shiftType: ShiftType;
    date: string;
    startDateTime: string;
    endDateTime: string;
  }>;
  warnings: string[];
  gaps: Array<{ date: string; shiftType: ShiftType; shortfall: number }>;
  saved?: { success: number; failed: number; errors: Array<{ date: string; error: string }> };
}
