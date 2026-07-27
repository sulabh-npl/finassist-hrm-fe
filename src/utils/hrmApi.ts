import axios from "axios";

const API_URL = import.meta.env.VITE_HRM_URL || "/api/hrm";

// HRM API Client - separate instance for microservice
const hrmApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add request interceptor to include authorization token
hrmApi.interceptors.request.use(
  (config) => {
    // Try to get token from various sources
    const token =
      localStorage.getItem("authToken") ||
      sessionStorage.getItem("authToken") ||
      (typeof window !== "undefined" ? localStorage.getItem("token") : null);

    if (token) {
      const bearerToken = token.startsWith("Bearer ")
        ? token
        : `Bearer ${token}`;
      config.headers.Authorization = bearerToken;
      console.log("[hrmApi] Authorization token added to request");
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// ============ ME (RBAC identity) ============
export const meApi = {
  get: (projectId: string) => hrmApi.get(`/${projectId}/me`),
};

// ============ DEPARTMENTS ============
export const departmentsApi = {
  list: (projectId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${projectId}/departments`, {
      params: { page, limit, ...filters },
    }),

  get: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/departments/${id}`),

  create: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/departments`, data),

  update: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/departments/${id}`, data),

  delete: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/departments/${id}`),

  // ============ DEPARTMENT HEADS (HOD) ============
  listHeads: (projectId: string, departmentId: string) =>
    hrmApi.get(`/${projectId}/departments/${departmentId}/heads`),

  addHead: (projectId: string, departmentId: string, userId: string) =>
    hrmApi.post(`/${projectId}/departments/${departmentId}/heads`, {
      userId,
    }),

  removeHead: (projectId: string, departmentId: string, userId: string) =>
    hrmApi.delete(
      `/${projectId}/departments/${departmentId}/heads/${userId}`,
    ),
};

// ============ EMPLOYEES ============
export const employeesApi = {
  list: (projectId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${projectId}/employees`, {
      params: { page, limit, ...filters },
    }),

  // Org-wide roster for assignment pickers (e.g. StaffSelect) - not gated by
  // MANAGE_EMPLOYEES like list() above, any project member can call this.
  listAssignable: (
    projectId: string,
    filters?: { departmentId?: string; search?: string; limit?: number },
  ) =>
    hrmApi.get(`/${projectId}/employees/assignable`, {
      params: { ...filters },
    }),

  getById: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/employees/${id}`),

  get: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/employees/${id}`),

  create: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/employees`, data),

  update: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/employees/${id}`, data),

  delete: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/employees/${id}`),

  // ============ EMPLOYEE SUB-RESOURCES ============
  getAttendance: (
    projectId: string,
    employeeId: string,
    page = 1,
    limit = 10,
  ) =>
    hrmApi.get(`/${projectId}/employees/${employeeId}/attendance`, {
      params: { page, limit },
    }),

  getTasks: (projectId: string, employeeId: string, page = 1, limit = 10) =>
    hrmApi.get(`/${projectId}/employees/${employeeId}/tasks`, {
      params: { page, limit },
    }),

  getTimeLogs: (projectId: string, employeeId: string, page = 1, limit = 10) =>
    hrmApi.get(`/${projectId}/employees/${employeeId}/timeLogs`, {
      params: { page, limit },
    }),

  getLeaveRecords: (
    projectId: string,
    employeeId: string,
    page = 1,
    limit = 10,
  ) =>
    hrmApi.get(`/${projectId}/employees/${employeeId}/leave`, {
      params: { page, limit },
    }),

  // ============ POINTS ============
  getPointsHistory: (
    projectId: string,
    employeeId: string,
    page = 1,
    limit = 10,
  ) =>
    hrmApi.get(`/${projectId}/employees/${employeeId}/points`, {
      params: { page, limit },
    }),

  awardPoints: (
    projectId: string,
    employeeId: string,
    data: { points: number; reason?: string },
  ) =>
    hrmApi.post(
      `/${projectId}/employees/${employeeId}/award-points`,
      data,
    ),

  // ============ HRM ADMIN PROMOTION ============
  promoteAdmin: (projectId: string, employeeId: string) =>
    hrmApi.post(`/${projectId}/employees/${employeeId}/admin`),

  demoteAdmin: (projectId: string, employeeId: string) =>
    hrmApi.delete(`/${projectId}/employees/${employeeId}/admin`),

  // ============ PERMISSION GRANTS (delegation) ============
  listPermissions: (projectId: string, employeeId: string) =>
    hrmApi.get(`/${projectId}/employees/${employeeId}/permissions`),

  grantPermissions: (
    projectId: string,
    employeeId: string,
    permissions: string[],
    scopeDepartmentId?: string | null,
  ) =>
    hrmApi.post(`/${projectId}/employees/${employeeId}/permissions`, {
      permissions,
      scopeDepartmentId: scopeDepartmentId ?? null,
    }),

  revokePermission: (
    projectId: string,
    employeeId: string,
    grantId: string,
  ) =>
    hrmApi.delete(
      `/${projectId}/employees/${employeeId}/permissions/${grantId}`,
    ),
};

// ============ ATTENDANCE ============
export const attendanceApi = {
  list: (projectId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${projectId}/attendance`, {
      params: { page, limit, ...filters },
    }),

  getMyRecords: (projectId: string, filters?: any) =>
    hrmApi.get(`/${projectId}/attendance/my-records`, {
      params: { ...filters },
    }),

  get: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/attendance/${id}`),

  getCurrent: (projectId: string) =>
    hrmApi.get(`/${projectId}/attendance/current`),

  clockIn: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/attendance/clock-in`, data),

  clockOut: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/attendance/clock-out`, data),

  create: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/attendance`, data),

  update: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/attendance/${id}`, data),

  delete: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/attendance/${id}`),
};

// ============ LEAVES ============
export const leavesApi = {
  list: (projectId: string, page = 1, limit = 10) =>
    hrmApi.get(`/${projectId}/leaves`, { params: { page, limit } }),

  getMyLeaves: (projectId: string, page = 1, limit = 10) =>
    hrmApi.get(`/${projectId}/leaves/my-requests`, {
      params: { page, limit },
    }),

  get: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/leaves/${id}`),

  create: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/leaves`, data),

  update: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/leaves/${id}`, data),

  delete: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/leaves/${id}`),

  approve: (projectId: string, id: string, data: any) =>
    hrmApi.post(`/${projectId}/leaves/${id}/approve`, data),

  reject: (projectId: string, id: string, data: any) =>
    hrmApi.post(`/${projectId}/leaves/${id}/reject`, data),
};

// ============ TIME SHEET ============
export const timeSheetApi = {
  // Shifts
  listShifts: (projectId: string) =>
    hrmApi.get(`/${projectId}/time-sheet/shifts`),
  createShift: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/time-sheet/shifts`, data),
  updateShift: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/time-sheet/shifts/${id}`, data),

  // Holidays
  listHolidays: (projectId: string, bsYear?: number, bsMonth?: number) =>
    hrmApi.get(`/${projectId}/time-sheet/holidays`, {
      params: { bsYear, bsMonth },
    }),
  createHoliday: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/time-sheet/holidays`, data),
  deleteHoliday: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/time-sheet/holidays/${id}`),

  // Leave policies
  listLeavePolicies: (projectId: string) =>
    hrmApi.get(`/${projectId}/time-sheet/leave-policies`),
  createLeavePolicy: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/time-sheet/leave-policies`, data),
  updateLeavePolicy: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/time-sheet/leave-policies/${id}`, data),
};

// ============ PAYROLL ============
export const payrollApi = {
  list: (projectId: string, filters?: any) =>
    hrmApi.get(`/${projectId}/payroll`, { params: { ...filters } }),

  compute: (
    projectId: string,
    data: {
      employeeId: string;
      bsYear: number;
      bsMonth: number;
      monthStartAd: string;
      monthEndAd: string;
    },
  ) => hrmApi.post(`/${projectId}/payroll/compute`, data),

  setAdjustments: (
    projectId: string,
    id: string,
    adjustments: { title: string; amount: number }[],
  ) =>
    hrmApi.post(`/${projectId}/payroll/${id}/adjustments`, {
      adjustments,
    }),

  generate: (projectId: string, id: string) =>
    hrmApi.post(`/${projectId}/payroll/${id}/generate`),

  markPaid: (
    projectId: string,
    id: string,
    data?: { paidOn?: string; paidAmount?: number },
  ) => hrmApi.post(`/${projectId}/payroll/${id}/mark-paid`, data || {}),

  verify: (projectId: string, id: string) =>
    hrmApi.post(`/${projectId}/payroll/${id}/verify`),

  verifyAll: (projectId: string, data: { bsYear: number; bsMonth: number }) =>
    hrmApi.post(`/${projectId}/payroll/verify-all`, data),

  release: (
    projectId: string,
    data: { bsYear: number; bsMonth: number; accountId: string },
  ) => hrmApi.post(`/${projectId}/payroll/release`, data),

  syncPaymentStatus: (
    projectId: string,
    data: { bsYear: number; bsMonth: number },
  ) => hrmApi.post(`/${projectId}/payroll/sync-payment-status`, data),

  deleteDraft: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/payroll/${id}`),
};

// ============ BOARDING ============
export const boardingApi = {
  list: (projectId: string, page = 1, limit = 10) =>
    hrmApi.get(`/${projectId}/boarding`, { params: { page, limit } }),

  get: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/boarding/${id}`),

  create: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/boarding`, data),

  update: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/boarding/${id}`, data),

  delete: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/boarding/${id}`),

  templates: (projectId: string) =>
    hrmApi.get(`/${projectId}/boarding/templates`),

  getTemplate: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/boarding/templates/${id}`),
};

// ============ PROJECTS ============
export const projectsApi = {
  list: (projectId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${projectId}/projects`, {
      params: { page, limit, ...filters },
    }),

  get: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/projects/${id}`),

  create: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/projects`, data),

  update: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/projects/${id}`, data),

  delete: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/projects/${id}`),

  // Members management
  getMembers: (projectId: string, subProjectId: string, page = 1, limit = 10) =>
    hrmApi.get(`/${projectId}/projects/${subProjectId}/members`, {
      params: { page, limit },
    }),

  addMembers: (projectId: string, subProjectId: string, memberIds: string[]) =>
    hrmApi.post(`/${projectId}/projects/${subProjectId}/members`, {
      memberIds,
    }),

  removeMember: (projectId: string, subProjectId: string, userId: string) =>
    hrmApi.delete(
      `/${projectId}/projects/${subProjectId}/members/${userId}`,
    ),
};

// ============ TASKS ============
export const tasksApi = {
  list: (projectId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${projectId}/tasks`, {
      params: { page, limit, ...filters },
    }),

  get: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/tasks/${id}`),

  create: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/tasks`, data),

  createEmployee: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/tasks/employee/create`, data),

  update: (orgId: string, id: string, data: any) =>
    hrmApi.put(`/${orgId}/tasks/${id}`, data),

  updateStatus: (orgId: string, id: string, status: string) =>
    hrmApi.patch(`/${orgId}/tasks/${id}/status`, { status }),

  delete: (orgId: string, id: string) =>
    hrmApi.delete(`/${orgId}/tasks/${id}`),

  assignUser: (orgId: string, taskId: string, userId: string) =>
    hrmApi.post(`/${orgId}/tasks/${taskId}/assign-user`, { userId }),

  removeUser: (orgId: string, taskId: string, userId: string) =>
    hrmApi.post(`/${orgId}/tasks/${taskId}/remove-user`, { userId }),

  assignTask: (orgId: string, taskId: string, userId: string) =>
    hrmApi.post(`/${orgId}/tasks/${taskId}/assign`, { userId }),

  completeTask: (orgId: string, taskId: string) =>
    hrmApi.post(`/${orgId}/tasks/${taskId}/complete`),

  pickUpTask: (orgId: string, taskId: string) =>
    hrmApi.post(`/${orgId}/tasks/${taskId}/pickup`),

  getAvailableDepartmentTasks: (orgId: string, page = 1, limit = 10) =>
    hrmApi.get(`/${orgId}/tasks/department/available`, {
      params: { page, limit },
    }),

  getAssignedDepartmentTasks: (orgId: string, page = 1, limit = 10) =>
    hrmApi.get(`/${orgId}/tasks/department/assigned`, {
      params: { page, limit },
    }),

  getTasksByDepartment: (
    orgId: string,
    departmentId: string,
    page = 1,
    limit = 10,
  ) =>
    hrmApi.get(`/${orgId}/tasks/department/${departmentId}`, {
      params: { page, limit },
    }),

  userMonthlyPoints: (orgId: string, month?: number, year?: number) =>
    hrmApi.get(`/${orgId}/tasks/dashboard/user/monthly-points`, {
      params: { month, year },
    }),

  userCompletedTasks: (orgId: string, page = 1, limit = 10) =>
    hrmApi.get(`/${orgId}/tasks/dashboard/user/completed-tasks`, {
      params: { page, limit },
    }),

  adminLeaderboard: (orgId: string, month?: number, year?: number) =>
    hrmApi.get(`/${orgId}/tasks/dashboard/admin/leaderboard`, {
      params: { month, year },
    }),

  setMonthlyGoal: (
    orgId: string,
    data: {
      candidateUserId: string;
      targetPoints: number;
      month?: number;
      year?: number;
    },
  ) => hrmApi.post(`/${orgId}/tasks/dashboard/user/monthly-points`, data),
};

// ============ TIME LOGS ============
export const timeLogsApi = {
  list: (orgId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${orgId}/time-logs`, {
      params: { page, limit, ...filters },
    }),

  get: (orgId: string, id: string) =>
    hrmApi.get(`/${orgId}/time-logs/${id}`),

  create: (orgId: string, data: any) =>
    hrmApi.post(`/${orgId}/time-logs`, data),

  update: (orgId: string, id: string, data: any) =>
    hrmApi.put(`/${orgId}/time-logs/${id}`, data),

  delete: (orgId: string, id: string) =>
    hrmApi.delete(`/${orgId}/time-logs/${id}`),
};

// ============ CATEGORIES ============
export const categoriesApi = {
  list: (orgId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${orgId}/categories`, {
      params: { page, limit, ...filters },
    }),

  get: (orgId: string, id: string) =>
    hrmApi.get(`/${orgId}/categories/${id}`),

  create: (orgId: string, data: any) =>
    hrmApi.post(`/${orgId}/categories`, data),

  update: (orgId: string, id: string, data: any) =>
    hrmApi.put(`/${orgId}/categories/${id}`, data),

  delete: (orgId: string, id: string) =>
    hrmApi.delete(`/${orgId}/categories/${id}`),
};

// ============ MANUAL POINTS ============
export const manualPointsApi = {
  list: (orgId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${orgId}/manual-points`, {
      params: { page, limit, ...filters },
    }),

  listAssignable: (orgId: string, page = 1, limit = 100) =>
    hrmApi.get(`/${orgId}/manual-points`, {
      params: { page, limit, canEmployeeAssign: true },
    }),

  get: (orgId: string, id: string) =>
    hrmApi.get(`/${orgId}/manual-points/${id}`),

  create: (orgId: string, data: any) =>
    hrmApi.post(`/${orgId}/manual-points`, data),

  update: (orgId: string, id: string, data: any) =>
    hrmApi.put(`/${orgId}/manual-points/${id}`, data),

  delete: (orgId: string, id: string) =>
    hrmApi.delete(`/${orgId}/manual-points/${id}`),

  calculateUserStoryPoints: (
    orgId: string,
    userId: string,
    manualPointsId?: string,
    fromDate?: string,
    toDate?: string,
  ) =>
    hrmApi.get(`/${orgId}/manual-points/calculate/story-points`, {
      params: { userId, manualPointsId, fromDate, toDate },
    }),
};

// ============ INCENTIVES ============
export const incentivesApi = {
  list: (orgId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${orgId}/incentives`, {
      params: { page, limit, ...filters },
    }),

  get: (orgId: string, id: string) =>
    hrmApi.get(`/${orgId}/incentives/${id}`),

  create: (orgId: string, data: any) =>
    hrmApi.post(`/${orgId}/incentives`, data),

  update: (orgId: string, id: string, data: any) =>
    hrmApi.put(`/${orgId}/incentives/${id}`, data),

  delete: (orgId: string, id: string) =>
    hrmApi.delete(`/${orgId}/incentives/${id}`),

  getEmployeeProgress: (orgId: string, employeeId: string) =>
    hrmApi.get(`/${orgId}/incentives/progress/${employeeId}`),

  getDepartmentIncentives: (orgId: string, departmentId: string) =>
    hrmApi.get(`/${orgId}/incentives/department/${departmentId}/list`),
};

// ============ SUGGESTIONS ============
export const suggestionsApi = {
  list: (orgId: string, page = 1, limit = 10, filters?: any) =>
    hrmApi.get(`/${orgId}/suggestions`, {
      params: { page, limit, ...filters },
    }),

  getById: (orgId: string, id: string) =>
    hrmApi.get(`/${orgId}/suggestions/${id}`),

  create: (orgId: string, data: any) =>
    hrmApi.post(`/${orgId}/suggestions`, data),

  update: (orgId: string, id: string, data: any) =>
    hrmApi.put(`/${orgId}/suggestions/${id}`, data),

  delete: (orgId: string, id: string) =>
    hrmApi.delete(`/${orgId}/suggestions/${id}`),

  allocatePoints: (orgId: string, id: string, pointsGiven: number) =>
    hrmApi.patch(`/${orgId}/suggestions/${id}/points`, { pointsGiven }),
};

// ============ OVERTIME PAY RATES ============
export const overtimePayRatesApi = {
  list: (orgId: string) => hrmApi.get(`/${orgId}/overtime-pay-rates`),

  get: (orgId: string, id: string) =>
    hrmApi.get(`/${orgId}/overtime-pay-rates/${id}`),

  create: (orgId: string, data: any) =>
    hrmApi.post(`/${orgId}/overtime-pay-rates`, data),

  update: (orgId: string, id: string, data: any) =>
    hrmApi.put(`/${orgId}/overtime-pay-rates/${id}`, data),

  delete: (orgId: string, id: string) =>
    hrmApi.delete(`/${orgId}/overtime-pay-rates/${id}`),
};

// ============ DUTY ROSTER ============
export const rosterApi = {
  list: (projectId: string, filters?: any) =>
    hrmApi.get(`/${projectId}/roster`, { params: filters }),

  get: (projectId: string, id: string) =>
    hrmApi.get(`/${projectId}/roster/${id}`),

  create: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/roster`, data),

  bulkCreate: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/roster/bulk`, data),

  autoGenerate: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/roster/auto-generate`, data),

  update: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/roster/${id}`, data),

  delete: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/roster/${id}`),

  // Rules
  getRules: (projectId: string) =>
    hrmApi.get(`/${projectId}/roster/rules/list`),

  createRule: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/roster/rules`, data),

  updateRule: (projectId: string, id: string, data: any) =>
    hrmApi.put(`/${projectId}/roster/rules/${id}`, data),

  deleteRule: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/roster/rules/${id}`),
};

// ============ SHIFT SWAP ============
export const shiftSwapApi = {
  list: (projectId: string, filters?: any) =>
    hrmApi.get(`/${projectId}/shift-swap`, { params: filters }),

  getMyRequests: (projectId: string) =>
    hrmApi.get(`/${projectId}/shift-swap/my-requests`),

  getAvailable: (projectId: string, filters?: any) =>
    hrmApi.get(`/${projectId}/shift-swap/available`, {
      params: filters,
    }),

  create: (projectId: string, data: any) =>
    hrmApi.post(`/${projectId}/shift-swap/request`, data),

  accept: (projectId: string, id: string) =>
    hrmApi.post(`/${projectId}/shift-swap/${id}/accept`),

  approve: (
    projectId: string,
    id: string,
    data: { approved: boolean; rejectedReason?: string },
  ) => hrmApi.post(`/${projectId}/shift-swap/${id}/approve`, data),

  cancel: (projectId: string, id: string) =>
    hrmApi.delete(`/${projectId}/shift-swap/${id}/cancel`),
};

export default hrmApi;
