import type { IconType } from "react-icons";
import {
  
    FiHome,
   
    FiUsers,
   
} from "react-icons/fi";


import type { ProjectPermission, Project, ProjectAccess } from "@/types/project";
import type { HrmPermission } from "@/types/hrm";

export type ErpPage = {
    id: string;
    title: string;
    description: string;
    isHighlighted?: boolean;
    section?:string
    icon?: IconType;
    requiredPermission?: ProjectPermission;
    adminOnly?: boolean;
    /** HRM-module pages: hide from the menu unless the user holds this HRM permission. */
    hrmPermission?: HrmPermission;
    children?: ErpPage[];
};

export type ErpModule = {
    id: string;
    title: string;
    hide?: boolean;
    icon: IconType;
    isStandalone?: boolean;
    /** Skip rendering the module's own header row; render its pages as flat top-level sidebar links instead. */
    flatten?: boolean;
    adminOnly?: boolean;
    pages: ErpPage[];
};



export function isProjectAdmin(access?: ProjectAccess | null) {
    return access?.accessLevel === "ADMIN" || access?.accessLevel === "OWNER";
}

export function hasProjectPermission(
    access: ProjectAccess | null | undefined,
    permission: ProjectPermission,
) {
    if (isProjectAdmin(access)) {
        return true;
    }

    const permissions = access?.role?.access ?? [];

    if (permissions.includes(permission)) {
        return true;
    }

    if (permission.startsWith("VIEW_")) {
        const managePermission = `MANAGE_${permission.slice(5)}` as ProjectPermission;
        return permissions.includes(managePermission);
    }

    return false;
}

export function hasProjectPermissions(
    access: ProjectAccess | null | undefined,
    permissions: ProjectPermission | ProjectPermission[],
) {
    if (Array.isArray(permissions)) {
        return permissions.every((permission) => hasProjectPermission(access, permission));
    }

    return hasProjectPermission(access, permissions);
}

/**
 * Filter modules' pages by the viewer's HRM permissions. Pages without an
 * `hrmPermission` are always visible (base employee access); management pages
 * are hidden unless `hrmCan` returns true. Modules left with no visible pages
 * are dropped (standalone modules are kept).
 */
export function filterHrmPages(
    modules: ErpModule[],
    hrmCan: (permission: HrmPermission) => boolean,
): ErpModule[] {
    return modules.flatMap((module) => {
        const pages = module.pages.filter(
            (page) => !page.hrmPermission || hrmCan(page.hrmPermission),
        );

        if (!module.isStandalone && pages.length === 0) {
            return [];
        }

        return [{ ...module, pages }];
    });
}

function canAccessItem(
    access: ProjectAccess | null | undefined,
    item: Pick<ErpPage, "requiredPermission" | "adminOnly">,
) {
    if (item.adminOnly) {
        return isProjectAdmin(access);
    }

    if (!item.requiredPermission) {
        return true;
    }

    return hasProjectPermissions(access, item.requiredPermission);
}

function resolveModules(modules: ErpModule[], access: ProjectAccess | null | undefined) {
    return modules.flatMap((module) => {
        if (module.adminOnly && !isProjectAdmin(access)) {
            return [];
        }
        if (module.hide) {
            return [];
        }

        const pages = module.pages.filter((page) => canAccessItem(access, page));

        if (!module.isStandalone && pages.length === 0) {
            return [];
        }

        return [
            {
                ...module,
                pages,
                hide: Boolean(module.hide),
            },
        ];
    });
}

export const getERPModules = (project: Project, access: ProjectAccess): ErpModule[] =>
    resolveModules(
        [
           
            {
                id: "hrm",
                title: "HRM",
                hide: !project.isHRMEnabled,
                icon: FiUsers,
                flatten: true,
                pages: [
                    {
                        id: "dashboard",
                        title: "Dashboard",
                        description: "Payroll, attendance and employee management",
                        isHighlighted: true,
                        icon: FiHome,
                    },
                    {
                        id: "employees",
                        title: "Employees",
                        description: "Manage employee profiles and records",
                        section:"People",
                        hrmPermission: "MANAGE_EMPLOYEES",
                    },
                    {
                        id: "departments",
                        title: "Departments",
                        section:"People",
                        description: "Organize teams and department managers",
                        hrmPermission: "MANAGE_DEPARTMENTS",
                    },
                    {
                        id: "attendance",
                        title: "Attendance",
                        section:"Time",
                        description: "Track clock-ins, clock-outs and attendance records",
                       
                    },
                    {
                        id: "leaves",
                        title: "Leaves",
                        description: "Review leave requests and policies",
                         section:"Time",
                       
                    },
                    {
                        id: "shifts",
                        title: "Shifts",
                        description: "Configure work shifts",
                         section:"Time",
                       
                        hrmPermission: "MANAGE_SHIFTS",
                    },
                    {
                        id: "roster",
                        title: "Duty Roster",
                        description: "Manage shift schedules, rules, and shift swaps",
                         section:"Time",
                        
                    },
                    {
                        id: "holidays",
                        title: "Holidays",
                        description: "Maintain the holiday calendar",
                         section:"Time",
                       
                    },
                    {
                        id: "overtime-pay",
                        title: "Overtime Rates",
                        description: "Configure overtime pay rates",
                        section:"Payroll",
                        
                        hrmPermission: "MANAGE_OVERTIME",
                    },
                    {
                        id: "overtime",
                        title: "Overtime",
                        description: "Review overtime by department",
                         section:"Time",
                        
                        hrmPermission: "MANAGE_ATTENDANCE",
                    },
                    {
                        id: "payroll",
                        title: "Payroll",
                        description: "Compute and manage payroll",
                        section:"Payroll",
                    
                        
                        hrmPermission: "MANAGE_PAYROLL",
                    },
                    {
                        id: "categories",
                        title: "Task Categories",
                        description: "Maintain HRM task categories",
                        section:"Work",
                     
                        hrmPermission: "MANAGE_CATEGORIES",
                    },
                    {
                        id: "manual-points",
                        title: "Manual Points",
                        description: "Configure manual point awards",
                       section:"Rewards",
                        hrmPermission: "MANAGE_MANUAL_POINTS",
                    },
                    {
                        id: "projects",
                        title: "Projects",
                        description: "Manage HRM projects and assignments",
                        section:"Work",
                    
                    },
                    {
                        id: "tasks",
                        title: "Tasks",
                        description: "Create and track employee tasks",
                        section:"Work",
                      
                    },
                    {
                        id: "story-points",
                        title: "Story Points",
                        description: "Review performance points and incentives",
                        section:"Rewards",
                        
                    },
                    {
                        id: "incentives",
                        title: "Incentives",
                        description: "Configure employee incentives",
                      
                         section:"Rewards",
                        hrmPermission: "MANAGE_INCENTIVES",
                    },
                    {
                        id: "suggestions",
                        title: "Suggestions",
                        description: "Review employee suggestions",
                         section:"Rewards",
                        
                    },
                ],
            },
           
        ],
        access,
    );