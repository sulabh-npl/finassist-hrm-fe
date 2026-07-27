// HRM-specific RBAC types. Mirrors the backend catalog in
// finassist-backend-hrm/src/lib/rbac.ts — keep the two in sync.

export type HrmRole = "ADMIN" | "HOD" | "EMPLOYEE";

export type HrmPermission =
    // Base — implicit for every employee
    | "CLOCK_ATTENDANCE"
    | "VIEW_OWN_ATTENDANCE"
    | "MANAGE_OWN_LEAVE"
    | "VIEW_HOLIDAYS"
    | "CREATE_SUGGESTION"
    | "VIEW_OWN_POINTS"
    // Manageable / grantable
    | "MANAGE_DEPARTMENTS"
    | "MANAGE_EMPLOYEES"
    | "MANAGE_LEAVES"
    | "MANAGE_ATTENDANCE"
    | "CREATE_PROJECT"
    | "MANAGE_PROJECTS"
    | "MANAGE_TASKS"
    | "MANAGE_CATEGORIES"
    | "MANAGE_MANUAL_POINTS"
    | "AWARD_POINTS"
    | "MANAGE_INCENTIVES"
    | "MANAGE_SUGGESTIONS"
    | "MANAGE_BOARDING"
    | "MANAGE_SHIFTS"
    | "MANAGE_HOLIDAYS"
    | "MANAGE_LEAVE_POLICIES"
    | "MANAGE_PAYROLL"
    | "MANAGE_OVERTIME"
    | "MANAGE_ROSTER"
    | "MANAGE_TIMELOGS"
    // Reserved — admin only
    | "MANAGE_HRM_ROLES";

export type HrmMe = {
    userId: string;
    employeeId: string | null;
    name: string | null;
    role: HrmRole;
    isAdmin: boolean;
    isHead: boolean;
    isManager: boolean;
    departmentId: string | null;
    headOfDepartmentIds: string[];
    reportingManagerUserId: string | null;
    permissions: HrmPermission[];
    grantablePermissions: HrmPermission[];
};

export type HrmPermissionGrant = {
    id: string;
    organizationId: string;
    userId: string;
    permission: HrmPermission;
    scopeDepartmentId: string | null;
    grantedBy: string;
    createdAt: string;
};

export type DepartmentHead = {
    userId: string;
    assignedBy: string;
    assignedAt: string;
    employee: {
        id: string;
        userId: string;
        name: string;
        jobTitle: string;
    } | null;
};

// Human-readable labels for the grantable permissions (used in admin UI).
export const HRM_PERMISSION_LABELS: Record<string, string> = {
    MANAGE_DEPARTMENTS: "Manage departments",
    MANAGE_EMPLOYEES: "Manage employees",
    MANAGE_LEAVES: "Manage leaves",
    MANAGE_ATTENDANCE: "Manage attendance",
    CREATE_PROJECT: "Create projects",
    MANAGE_PROJECTS: "Manage projects",
    MANAGE_TASKS: "Manage tasks",
    MANAGE_CATEGORIES: "Manage categories",
    MANAGE_MANUAL_POINTS: "Manage manual points",
    AWARD_POINTS: "Award points",
    MANAGE_INCENTIVES: "Manage incentives",
    MANAGE_SUGGESTIONS: "Manage suggestions",
    MANAGE_BOARDING: "Manage onboarding",
    MANAGE_SHIFTS: "Manage shifts",
    MANAGE_HOLIDAYS: "Manage holidays",
    MANAGE_LEAVE_POLICIES: "Manage leave policies",
    MANAGE_PAYROLL: "Manage payroll",
    MANAGE_OVERTIME: "Manage overtime rates",
    MANAGE_ROSTER: "Manage roster",
    MANAGE_TIMELOGS: "Manage time logs",
};
