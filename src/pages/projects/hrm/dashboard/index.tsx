import { useParams } from "@/pages/projects/hrm/router";
import { useState, useEffect } from "react";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import {
  attendanceApi,
  employeesApi,
  tasksApi,
  manualPointsApi,
  incentivesApi,
} from "@/utils/hrmApi";
import { api } from "@/utils/api";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ClockInOutCard } from "@/components/hrm/ClockInOutCard";
import {
  Loader2,
  CheckCircle2,
  Search,
  Users,
  UserCheck,
  UserX,
  Trophy,
  ChevronDown,
  TrendingUp,
} from "lucide-react";
import { Input } from "@/components/ui/input";

interface EmployeePerformance {
  userId: string;
  userName: string;
  employeeId: string;
  totalPoints: number;
  completedTasks: number;
  tasks?: Array<{
    id: string;
    title: string;
    points: number;
    completedAt?: string;
    projectName?: string;
  }>;
  incentiveProgress?: Array<{
    incentiveId: string;
    threshold: number;
    incentiveAmount: number;
    currentPoints: number;
    isEarned: boolean;
    progress: string;
    progressPercentage: number;
  }>;
}

interface UserPerformance {
  totalPoints: number;
  completedTasks: number;
  monthlyGoal: number;
}

interface TaskMetrics {
  completedThisMonth: number;
  storyPointsThisMonth: number;
}

interface EmployeeOption {
  id: string;
  userId: string;
  name: string;
  jobTitle: string;
  email?: string;
}

interface CompletedTaskLog {
  id: string;
  title: string;
  points: number;
  completedAt?: string;
  projectName?: string;
  description?: string;
}

interface AdminStats {
  totalEmployees: number;
  presentEmployees: number;
  absentEmployees: number;
}

interface OrgUserAccess {
  userId: string;
  user: {
    email?: string;
  };
}

interface SalesBasedStoryPoints {
  storyPoints: number;
  manualPointsType: "STANDARD" | "SALES" | null;
  totalRevenue: number;
  ordersCount: number;
}

export default function DashboardPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access, user } = useAuth();
  const { toast } = useToast();

  // State
  const [userPerformance, setUserPerformance] = useState<UserPerformance>({
    totalPoints: 0,
    completedTasks: 0,
    monthlyGoal: 0,
  });
  const [taskMetrics, setTaskMetrics] = useState<TaskMetrics>({
    completedThisMonth: 0,
    storyPointsThisMonth: 0,
  });
  const [adminStats, setAdminStats] = useState<AdminStats>({
    totalEmployees: 0,
    presentEmployees: 0,
    absentEmployees: 0,
  });
  const [employeeStats, setEmployeeStats] = useState<EmployeePerformance[]>([]);
  const [filteredStats, setFilteredStats] = useState<EmployeePerformance[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [myCompletedTasks, setMyCompletedTasks] = useState<CompletedTaskLog[]>(
    [],
  );
  const [selectedUser, setSelectedUser] = useState<EmployeePerformance | null>(
    null,
  );
  const [employeeOptions, setEmployeeOptions] = useState<EmployeeOption[]>([]);
  const [goalCandidateSearch, setGoalCandidateSearch] = useState("");
  const [goalCandidateUserId, setGoalCandidateUserId] = useState("");
  const [goalTargetPointsInput, setGoalTargetPointsInput] = useState("0");
  const [showGoalCandidateDropdown, setShowGoalCandidateDropdown] =
    useState(false);
  const [savingGoal, setSavingGoal] = useState(false);
  const [orgUserEmailMap, setOrgUserEmailMap] = useState<
    Record<string, string>
  >({});

  // Sales-based story points
  const [salesStoryPoints, setSalesStoryPoints] =
    useState<SalesBasedStoryPoints | null>(null);
  const [loadingSalesData, setLoadingSalesData] = useState(false);

  // Task log pagination and filtering
  const [myTasksPage, setMyTasksPage] = useState(1);
  const [myTasksLimit] = useState(5);
  const [myTasksSearch, setMyTasksSearch] = useState("");
  const [selectedUserTasksPage, setSelectedUserTasksPage] = useState(1);
  const [selectedUserTasksLimit] = useState(5);
  const [selectedUserTasksSearch, setSelectedUserTasksSearch] = useState("");

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const canViewTeamPerformance =
    isOwner ||
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER";

  const toNumber = (value: unknown): number => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  // Load data on mount
  useEffect(() => {
    loadDashboardData();
  }, [orgId]);

  useEffect(() => {
    applyFilters();
  }, [employeeStats, searchTerm, filterType]);

  useEffect(() => {
    if (!canViewTeamPerformance || !showGoalCandidateDropdown) {
      return;
    }

    const timer = setTimeout(() => {
      loadEmployeeOptions(goalCandidateSearch);
    }, 250);

    return () => clearTimeout(timer);
  }, [goalCandidateSearch, showGoalCandidateDropdown, canViewTeamPerformance]);

  // Helper function to fetch sales story points data
  const fetchSalesStoryPoints =
    async (): Promise<SalesBasedStoryPoints | null> => {
      try {
        // Get current month's date range
        const today = new Date();
        const firstDayOfMonth = new Date(
          today.getFullYear(),
          today.getMonth(),
          1,
        );
        const lastDayOfMonth = new Date(
          today.getFullYear(),
          today.getMonth() + 1,
          0,
        );

        const fromDate = firstDayOfMonth.toISOString().split("T")[0];
        const toDate = lastDayOfMonth.toISOString().split("T")[0];

        // Get all SALES type manual points
        const manualPointsResponse = await manualPointsApi.list(
          orgId!,
          1,
          100,
          {
            search: "",
          },
        );
        const manualPoints = manualPointsResponse.data?.data || [];

        // Find SALES type manual points
        const salesManualPoints = manualPoints.find(
          (p: any) => p.type === "SALES",
        );

        if (salesManualPoints) {
          const response = await manualPointsApi.calculateUserStoryPoints(
            orgId!,
            user?.id || "",
            salesManualPoints.id,
            fromDate,
            toDate,
          );
          return response.data?.data || null;
        }
        return null;
      } catch (error) {
        console.error("[Dashboard] Error loading sales story points:", error);
        return null;
      }
    };

  const loadDashboardData = async () => {
    try {
      setLoadingSalesData(true);

      // Load main data and sales data in parallel
      const [pointsResponse, tasksResponse, salesData] = await Promise.all([
        tasksApi.userMonthlyPoints(orgId!),
        tasksApi.userCompletedTasks(orgId!),
        fetchSalesStoryPoints(),
      ]);

      // Process main data
      const pointsPayload = pointsResponse.data?.data || pointsResponse.data;
      const tasksPagination = tasksResponse.data?.pagination;

      setUserPerformance({
        totalPoints: pointsPayload?.totalPoints || 0,
        monthlyGoal: toNumber(pointsPayload?.monthlyGoal || 0),
        completedTasks:
          tasksPagination?.total ||
          (Array.isArray(tasksResponse.data?.data)
            ? tasksResponse.data.data.length
            : 0),
      });

      setMyCompletedTasks(
        (tasksResponse.data?.data || []).map((task: any) => ({
          id: String(task.id),
          title: String(task.title || "Untitled"),
          points: toNumber(task.points),
          completedAt: task.completedAt,
          projectName: task.projectName,
          description: task.description,
        })),
      );

      // Get user metrics
      setTaskMetrics({
        completedThisMonth: toNumber(
          pointsPayload?.completedThisMonth ??
            pointsPayload?.tasksCompleted ??
            0,
        ),
        storyPointsThisMonth: pointsPayload?.totalPoints || 0,
      });

      // Set sales data
      setSalesStoryPoints(salesData);
      setLoadingSalesData(false);

      if (canViewTeamPerformance) {
        // Load admin-specific data
        await Promise.all([loadAdminStats(), loadOrgUserEmails()]);

        await loadEmployeeOptions("");

        const adminResponse = await tasksApi.adminLeaderboard(orgId!);
        const rawLeaderboard =
          adminResponse.data?.data?.leaderboard ||
          adminResponse.data?.leaderboard ||
          [];

        const leaderboard: EmployeePerformance[] = rawLeaderboard.map(
          (item: any) => ({
            userId: String(item.userId || ""),
            employeeId: String(item.employeeId || item.id || ""),
            userName: String(item.userName || item.name || "Unknown"),
            totalPoints: toNumber(item.totalPoints ?? item.points),
            completedTasks: toNumber(
              item.completedTasks ?? item.tasksCompleted ?? item.taskCount,
            ),
            tasks: Array.isArray(item.tasks)
              ? item.tasks.map((task: any) => ({
                  id: String(task.id || ""),
                  title: String(task.title || "Untitled"),
                  points: toNumber(task.points),
                  completedAt: task.completedAt,
                  projectName: task.projectName,
                }))
              : [],
            incentiveProgress: [],
          }),
        );

        // Fetch incentive progress for each employee in parallel
        const leaderboardWithIncentives = await Promise.all(
          leaderboard.map(async (emp) => {
            try {
              if (emp.employeeId) {
                const incentiveResponse =
                  await incentivesApi.getEmployeeProgress(
                    orgId!,
                    emp.employeeId,
                  );
                emp.incentiveProgress = incentiveResponse.data?.data || [];
              }
            } catch (err) {
              // Silently fail for incentive fetching - it's optional
              emp.incentiveProgress = [];
            }
            return emp;
          }),
        );

        setEmployeeStats(leaderboardWithIncentives);
        setFilteredStats(leaderboardWithIncentives);
      }
    } catch (error) {
      console.error("[Dashboard] Error loading data:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive",
      });
      setLoadingSalesData(false);
    } finally {
      setLoadingSalesData(false);
    }
  };

  const loadOrgUserEmails = async () => {
    let orgUsers: OrgUserAccess[] = [];
    try {
      const orgUsersResponse = await api.get(`/projects/${orgId}/users`);
      orgUsers = Array.isArray(orgUsersResponse.data?.access)
        ? orgUsersResponse.data.access
        : [];
    } catch (_error) {
      orgUsers = [];
    }

    const emailMap: Record<string, string> = {};
    orgUsers.forEach((u) => {
      emailMap[String(u.userId)] = u.user?.email || "";
    });

    setOrgUserEmailMap(emailMap);
  };

  const loadEmployeeOptions = async (search: string) => {
    const filters = search.trim() ? { search: search.trim() } : undefined;
    const response = await employeesApi.list(orgId!, 1, 100, filters);
    const rows = Array.isArray(response.data?.data) ? response.data.data : [];

    const options: EmployeeOption[] = rows.map((employee: any) => ({
      id: String(employee.id || ""),
      userId: String(employee.userId || ""),
      name: String(employee.name || "Unknown"),
      jobTitle: String(employee.jobTitle || "No job title"),
      email:
        employee.email ||
        employee.user?.email ||
        orgUserEmailMap[String(employee.userId || "")] ||
        undefined,
    }));

    setEmployeeOptions(options);

    if (options.length > 0 && !goalCandidateUserId) {
      setGoalCandidateUserId(options[0].userId);
    }
  };

  const loadAdminStats = async () => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const [employeesResponse, presentResponse, absentResponse] =
      await Promise.all([
        employeesApi.list(orgId!, 1, 1),
        attendanceApi.list(orgId!, 1, 1, {
          status: "PRESENT",
          dateFrom: todayStart.toISOString(),
          dateTo: todayEnd.toISOString(),
        }),
        attendanceApi.list(orgId!, 1, 1, {
          status: "ABSENT",
          dateFrom: todayStart.toISOString(),
          dateTo: todayEnd.toISOString(),
        }),
      ]);

    setAdminStats({
      totalEmployees:
        toNumber(employeesResponse.data?.pagination?.total) ||
        (Array.isArray(employeesResponse.data?.data)
          ? employeesResponse.data.data.length
          : 0),
      presentEmployees:
        toNumber(presentResponse.data?.pagination?.total) ||
        (Array.isArray(presentResponse.data?.data)
          ? presentResponse.data.data.length
          : 0),
      absentEmployees:
        toNumber(absentResponse.data?.pagination?.total) ||
        (Array.isArray(absentResponse.data?.data)
          ? absentResponse.data.data.length
          : 0),
    });
  };

  const applyFilters = () => {
    let result = [...employeeStats];

    if (result.length === 0) {
      setFilteredStats([]);
      return;
    }

    // Search filter
    if (searchTerm.trim()) {
      result = result.filter(
        (emp) =>
          emp.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
          emp.userId.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    // Filter by performance type
    if (filterType === "top") {
      const maxPoints = Math.max(...employeeStats.map((e) => e.totalPoints));
      const threshold = maxPoints * 0.9;
      result = result.filter((emp) => emp.totalPoints >= threshold);
    } else if (filterType === "high") {
      const sorted = [...employeeStats].sort(
        (a, b) => b.totalPoints - a.totalPoints,
      );
      const median = sorted[Math.floor(sorted.length / 2)].totalPoints;
      result = result.filter((emp) => emp.totalPoints >= median);
    } else if (filterType === "productive") {
      result = result.sort((a, b) => b.completedTasks - a.completedTasks);
    }

    result.sort((a, b) => b.totalPoints - a.totalPoints);
    setFilteredStats(result);
  };

  // Filter and paginate my completed tasks
  const getFilteredMyTasks = () => {
    let filtered = myCompletedTasks;

    if (myTasksSearch.trim()) {
      filtered = filtered.filter(
        (task) =>
          task.title.toLowerCase().includes(myTasksSearch.toLowerCase()) ||
          (task.projectName
            ?.toLowerCase()
            .includes(myTasksSearch.toLowerCase()) ??
            false),
      );
    }

    return filtered;
  };

  const getPaginatedMyTasks = () => {
    const filtered = getFilteredMyTasks();
    const start = (myTasksPage - 1) * myTasksLimit;
    return filtered.slice(start, start + myTasksLimit);
  };

  const getMyTasksPageCount = () => {
    return Math.ceil(getFilteredMyTasks().length / myTasksLimit);
  };

  // Filter and paginate selected user tasks
  const getFilteredSelectedUserTasks = () => {
    if (!selectedUser?.tasks) return [];
    let filtered = selectedUser.tasks;

    if (selectedUserTasksSearch.trim()) {
      filtered = filtered.filter(
        (task) =>
          task.title
            .toLowerCase()
            .includes(selectedUserTasksSearch.toLowerCase()) ||
          (task.projectName
            ?.toLowerCase()
            .includes(selectedUserTasksSearch.toLowerCase()) ??
            false),
      );
    }

    return filtered;
  };

  const getPaginatedSelectedUserTasks = () => {
    const filtered = getFilteredSelectedUserTasks();
    const start = (selectedUserTasksPage - 1) * selectedUserTasksLimit;
    return filtered.slice(start, start + selectedUserTasksLimit);
  };

  const getSelectedUserTasksPageCount = () => {
    return Math.ceil(
      getFilteredSelectedUserTasks().length / selectedUserTasksLimit,
    );
  };

  const handleSetMonthlyGoal = async () => {
    if (!goalCandidateUserId) {
      toast({
        title: "Missing candidate",
        description: "Please select an employee",
        variant: "destructive",
      });
      return;
    }

    const parsedTargetPoints = Number(goalTargetPointsInput);

    if (!Number.isFinite(parsedTargetPoints) || parsedTargetPoints < 0) {
      toast({
        title: "Invalid points",
        description: "Target points must be 0 or greater",
        variant: "destructive",
      });
      return;
    }

    try {
      setSavingGoal(true);
      await tasksApi.setMonthlyGoal(orgId!, {
        candidateUserId: goalCandidateUserId,
        targetPoints: Math.round(parsedTargetPoints),
      });

      toast({
        title: "Goal saved",
        description: "Monthly story point goal updated",
      });

      await loadDashboardData();
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error?.response?.data?.message || "Failed to save monthly goal",
        variant: "destructive",
      });
    } finally {
      setSavingGoal(false);
    }
  };

  const filteredGoalCandidates = employeeOptions;

  const selectedGoalCandidate = employeeOptions.find(
    (employee) => employee.userId === goalCandidateUserId,
  );

  const getCandidateLabel = (employee: EmployeeOption) =>
    `${employee.name} (${employee.jobTitle})`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-gray-600 mt-1">
          Unified HRM dashboard and performance
        </p>
      </div>

      {canViewTeamPerformance ? (
        <div>
          <h2 className="text-2xl font-bold mb-4">Admin Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">
                    Number of Employees
                  </p>
                  <p className="text-3xl font-bold text-slate-800 mt-2">
                    {adminStats.totalEmployees}
                  </p>
                </div>
                <Users className="w-6 h-6 text-slate-500" />
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">
                    Employees Present
                  </p>
                  <p className="text-3xl font-bold text-green-600 mt-2">
                    {adminStats.presentEmployees}
                  </p>
                </div>
                <UserCheck className="w-6 h-6 text-green-500" />
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-600 font-medium">
                    Employees Absent
                  </p>
                  <p className="text-3xl font-bold text-red-600 mt-2">
                    {adminStats.absentEmployees}
                  </p>
                </div>
                <UserX className="w-6 h-6 text-red-500" />
              </div>
            </Card>
          </div>

          <Card className="p-6 mt-4">
            <h3 className="text-lg font-semibold mb-4">
              Set Monthly Story Point Goal
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5">
                <label className="text-sm text-gray-600 mb-1 block">
                  Candidate
                </label>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setShowGoalCandidateDropdown(!showGoalCandidateDropdown)
                    }
                    className="w-full border rounded-md px-3 py-2 text-sm text-left flex items-center justify-between bg-white hover:bg-gray-50 min-h-[40px]"
                  >
                    <span className="text-gray-700">
                      {selectedGoalCandidate
                        ? getCandidateLabel(selectedGoalCandidate)
                        : "Select candidate"}
                    </span>
                    <ChevronDown className="w-4 h-4 text-gray-500" />
                  </button>

                  {showGoalCandidateDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border rounded-md shadow-lg z-10">
                      <div className="p-2 border-b">
                        <Input
                          type="text"
                          placeholder="Search by employee..."
                          value={goalCandidateSearch}
                          onChange={(e) =>
                            setGoalCandidateSearch(e.target.value)
                          }
                          className="text-sm"
                          autoFocus
                        />
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {filteredGoalCandidates.length > 0 ? (
                          filteredGoalCandidates.map((employee) => (
                            <button
                              key={employee.userId || employee.id}
                              type="button"
                              onClick={() => {
                                setGoalCandidateUserId(employee.userId);
                                setShowGoalCandidateDropdown(false);
                                setGoalCandidateSearch("");
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-blue-50 text-sm"
                            >
                              <span className="block">
                                {getCandidateLabel(employee)}
                              </span>
                            </button>
                          ))
                        ) : (
                          <div className="px-3 py-2 text-sm text-gray-500">
                            No candidates found
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="md:col-span-4">
                <label className="text-sm text-gray-600 mb-1 block">
                  Target Points
                </label>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={goalTargetPointsInput}
                  onChange={(e) => setGoalTargetPointsInput(e.target.value)}
                  placeholder="Enter target points"
                />
              </div>
              <div className="md:col-span-3">
                <Button
                  onClick={handleSetMonthlyGoal}
                  disabled={savingGoal}
                  className="w-full"
                >
                  {savingGoal ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : null}
                  Save Goal
                </Button>
              </div>
            </div>
          </Card>
        </div>
      ) : null}

      {/* Clock In/Out Section */}
      <ClockInOutCard projectId={orgId!} />

      {/* Performance Metrics Section */}
      <div>
        <h2 className="text-2xl font-bold mb-4">Your Performance</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Story Points This Month */}
          <Card className="p-6">
            <div className="flex items-start justify-between">
              <div className="w-full">
                <p className="text-sm text-gray-600 font-medium">
                  Story Points This Month
                </p>
                {loadingSalesData ? (
                  <div className="mt-2 space-y-2">
                    <div className="h-8 bg-gray-200 rounded animate-pulse w-20"></div>
                    <div className="h-3 bg-gray-100 rounded animate-pulse w-40"></div>
                  </div>
                ) : (
                  <>
                    <p className="text-3xl font-bold text-blue-600 mt-2">
                      {taskMetrics.storyPointsThisMonth +
                        (salesStoryPoints?.storyPoints || 0)}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Tasks: {taskMetrics.storyPointsThisMonth} + Sales:{" "}
                      {salesStoryPoints?.storyPoints || 0}
                    </p>
                  </>
                )}
              </div>
              {loadingSalesData ? (
                <Loader2 className="w-6 h-6 text-blue-400 animate-spin flex-shrink-0" />
              ) : (
                <CheckCircle2 className="w-6 h-6 text-blue-500 flex-shrink-0" />
              )}
            </div>
          </Card>

          {/* Tasks Completed This Month */}
          <Card className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">
                  Tasks Completed
                </p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {taskMetrics.completedThisMonth}
                </p>
              </div>
              <CheckCircle2 className="w-6 h-6 text-green-500" />
            </div>
          </Card>

          {/* Monthly Goal */}
          <Card className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">
                  Monthly Goal
                </p>
                <p className="text-3xl font-bold text-amber-600 mt-2">
                  {userPerformance.monthlyGoal}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Progress:{" "}
                  {taskMetrics.storyPointsThisMonth +
                    (salesStoryPoints?.storyPoints || 0)}
                  /{userPerformance.monthlyGoal || 0}
                </p>
              </div>
              <Trophy className="w-6 h-6 text-amber-500" />
            </div>
          </Card>

          {/* Total Points */}
          <Card className="p-6">
            <div className="flex items-start justify-between">
              <div className="w-full">
                <p className="text-sm text-gray-600 font-medium">
                  Total Points
                </p>
                {loadingSalesData ? (
                  <div className="mt-2 space-y-2">
                    <div className="h-8 bg-gray-200 rounded animate-pulse w-20"></div>
                    <div className="h-3 bg-gray-100 rounded animate-pulse w-32"></div>
                  </div>
                ) : (
                  <>
                    <p className="text-3xl font-bold text-purple-600 mt-2">
                      {userPerformance.totalPoints +
                        (salesStoryPoints?.storyPoints || 0)}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Task Points: {userPerformance.totalPoints} + Sales:{" "}
                      {salesStoryPoints?.storyPoints || 0}
                    </p>
                  </>
                )}
              </div>
              {loadingSalesData ? (
                <Loader2 className="w-6 h-6 text-purple-400 animate-spin flex-shrink-0" />
              ) : (
                <CheckCircle2 className="w-6 h-6 text-purple-500 flex-shrink-0" />
              )}
            </div>
          </Card>

          {/* Sales-Based Story Points Card */}
          {(salesStoryPoints || loadingSalesData) && (
            <Card
              className={`p-6 border-l-4 ${
                loadingSalesData
                  ? "border-l-gray-300"
                  : salesStoryPoints?.manualPointsType === "SALES"
                    ? "border-l-emerald-500"
                    : "border-l-gray-300"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="w-full">
                  <p className="text-sm text-gray-600 font-medium">
                    Story Points from Sales
                  </p>
                  {loadingSalesData ? (
                    <div className="mt-2 space-y-2">
                      <div className="h-8 bg-gray-200 rounded animate-pulse w-20"></div>
                      <div className="h-3 bg-gray-100 rounded animate-pulse w-48"></div>
                    </div>
                  ) : (
                    <>
                      <p className="text-3xl font-bold text-emerald-600 mt-2">
                        {salesStoryPoints?.storyPoints || 0}
                      </p>
                      {salesStoryPoints?.manualPointsType === "SALES" && (
                        <p className="text-xs text-gray-500 mt-1">
                          Revenue: ৳
                          {salesStoryPoints.totalRevenue.toLocaleString()} •{" "}
                          {salesStoryPoints.ordersCount} orders
                        </p>
                      )}
                    </>
                  )}
                </div>
                {loadingSalesData ? (
                  <Loader2 className="w-6 h-6 text-emerald-400 animate-spin flex-shrink-0" />
                ) : (
                  <TrendingUp className="w-6 h-6 text-emerald-500 flex-shrink-0" />
                )}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Team Performance Section */}
      {canViewTeamPerformance ? (
        <div>
          <h2 className="text-2xl font-bold mb-4">Team Performance</h2>

          {employeeStats.length > 0 ? (
            <>
              {/* Search and Filter */}
              <div className="space-y-4 mb-6">
                <div className="relative">
                  <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
                  <Input
                    placeholder="Search by name or user id..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 py-2"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    variant={filterType === "all" ? "default" : "outline"}
                    onClick={() => setFilterType("all")}
                    size="sm"
                  >
                    All
                  </Button>
                  <Button
                    variant={filterType === "top" ? "default" : "outline"}
                    onClick={() => setFilterType("top")}
                    size="sm"
                  >
                    Top Performers
                  </Button>
                  <Button
                    variant={filterType === "high" ? "default" : "outline"}
                    onClick={() => setFilterType("high")}
                    size="sm"
                  >
                    High Performers
                  </Button>
                  <Button
                    variant={
                      filterType === "productive" ? "default" : "outline"
                    }
                    onClick={() => setFilterType("productive")}
                    size="sm"
                  >
                    Most Productive
                  </Button>
                </div>
              </div>

              {/* Leaderboard */}
              {filteredStats.length > 0 ? (
                <Card className="p-4 border-l-4 border-l-amber-500 mb-4 bg-amber-50/40">
                  <div className="flex items-center gap-3">
                    <Trophy className="w-5 h-5 text-amber-600" />
                    <div>
                      <p className="text-sm text-gray-700">Top Performer</p>
                      <p className="text-lg font-semibold text-amber-700">
                        {filteredStats[0].userName}
                      </p>
                      <p className="text-sm text-gray-600">
                        {filteredStats[0].totalPoints} points,{" "}
                        {filteredStats[0].completedTasks} tasks
                      </p>
                    </div>
                  </div>
                </Card>
              ) : null}

              <Card className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                          User ID
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                          Story Points
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                          Tasks Completed
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase">
                          Incentive Progress
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStats.map((emp, idx) => (
                        <tr
                          key={emp.userId}
                          className={`${idx % 2 === 0 ? "bg-white" : "bg-gray-50"} cursor-pointer hover:bg-blue-50`}
                          onClick={() => setSelectedUser(emp)}
                        >
                          <td className="px-6 py-3 text-sm text-gray-600">
                            {emp.userId}
                          </td>
                          <td className="px-6 py-3 text-sm font-medium">
                            {emp.userName}
                          </td>
                          <td className="px-6 py-3 text-sm text-blue-600 font-semibold">
                            {emp.totalPoints}
                          </td>
                          <td className="px-6 py-3 text-sm text-green-600 font-semibold">
                            {emp.completedTasks}
                          </td>
                          <td className="px-6 py-3 text-sm">
                            {emp.incentiveProgress &&
                            emp.incentiveProgress.length > 0 ? (
                              <div className="space-y-1">
                                {emp.incentiveProgress.map((incentive) => (
                                  <div
                                    key={incentive.incentiveId}
                                    className="flex items-center gap-2"
                                  >
                                    <div className="flex-1">
                                      <div className="text-xs text-gray-600">
                                        {incentive.progress}
                                      </div>
                                      <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                        <div
                                          className="h-full bg-blue-500"
                                          style={{
                                            width: `${Math.min(
                                              incentive.progressPercentage,
                                              100,
                                            )}%`,
                                          }}
                                        />
                                      </div>
                                    </div>
                                    <span
                                      className={`text-xs px-2 py-0.5 rounded ${
                                        incentive.isEarned
                                          ? "bg-green-100 text-green-800"
                                          : "bg-gray-100 text-gray-700"
                                      }`}
                                    >
                                      ${incentive.incentiveAmount.toFixed(0)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-gray-500">
                                No active incentives
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>

              {selectedUser ? (
                <Card className="p-4 mt-4">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold">
                      {selectedUser.userName} - Completed Task Log
                    </h3>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedUser(null);
                        setSelectedUserTasksPage(1);
                        setSelectedUserTasksSearch("");
                      }}
                    >
                      Close
                    </Button>
                  </div>

                  {/* Search and filter */}
                  <div className="mb-4">
                    <Input
                      placeholder="Search tasks or projects..."
                      value={selectedUserTasksSearch}
                      onChange={(e) => {
                        setSelectedUserTasksSearch(e.target.value);
                        setSelectedUserTasksPage(1);
                      }}
                      className="w-full"
                    />
                  </div>

                  <div className="overflow-x-auto border rounded-lg">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-2 text-left">Task</th>
                          <th className="px-4 py-2 text-left">Project</th>
                          <th className="px-4 py-2 text-left">Points</th>
                          <th className="px-4 py-2 text-left">Completed At</th>
                        </tr>
                      </thead>
                      <tbody>
                        {getPaginatedSelectedUserTasks().map((task) => (
                          <tr key={task.id} className="border-b">
                            <td className="px-4 py-2">{task.title}</td>
                            <td className="px-4 py-2">
                              {task.projectName || "Department"}
                            </td>
                            <td className="px-4 py-2">{task.points}</td>
                            <td className="px-4 py-2">
                              {task.completedAt
                                ? new Date(task.completedAt).toLocaleString()
                                : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {getFilteredSelectedUserTasks().length === 0 && (
                      <p className="p-4 text-gray-500 text-sm">
                        No task logs available for this user.
                      </p>
                    )}
                  </div>

                  {/* Pagination for selected user tasks */}
                  {getFilteredSelectedUserTasks().length > 0 && (
                    <div className="flex items-center justify-between mt-4">
                      <span className="text-sm text-gray-600">
                        Showing{" "}
                        {getPaginatedSelectedUserTasks().length > 0
                          ? (selectedUserTasksPage - 1) *
                              selectedUserTasksLimit +
                            1
                          : 0}{" "}
                        -{" "}
                        {Math.min(
                          selectedUserTasksPage * selectedUserTasksLimit,
                          getFilteredSelectedUserTasks().length,
                        )}{" "}
                        of {getFilteredSelectedUserTasks().length}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={selectedUserTasksPage === 1}
                          onClick={() =>
                            setSelectedUserTasksPage(selectedUserTasksPage - 1)
                          }
                        >
                          Previous
                        </Button>
                        <span className="text-sm text-gray-600 px-2 py-1">
                          Page {selectedUserTasksPage} of{" "}
                          {getSelectedUserTasksPageCount()}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={
                            selectedUserTasksPage >=
                            getSelectedUserTasksPageCount()
                          }
                          onClick={() =>
                            setSelectedUserTasksPage(selectedUserTasksPage + 1)
                          }
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </Card>
              ) : null}
            </>
          ) : (
            <Card className="p-6 text-center text-gray-600">
              No performance data available
            </Card>
          )}
        </div>
      ) : null}

      <div>
        <h2 className="text-2xl font-bold mb-4">Your Completed Task Log</h2>

        {/* Search filter */}
        <div className="mb-4">
          <Input
            placeholder="Search tasks or projects..."
            value={myTasksSearch}
            onChange={(e) => {
              setMyTasksSearch(e.target.value);
              setMyTasksPage(1);
            }}
            className="w-full"
          />
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Task</th>
                  <th className="px-4 py-3 text-left font-semibold">Project</th>
                  <th className="px-4 py-3 text-left font-semibold">Points</th>
                  <th className="px-4 py-3 text-left font-semibold">
                    Completed At
                  </th>
                </tr>
              </thead>
              <tbody>
                {getPaginatedMyTasks().map((task) => (
                  <tr key={task.id} className="border-b">
                    <td className="px-4 py-3">{task.title}</td>
                    <td className="px-4 py-3">
                      {task.projectName || "Department"}
                    </td>
                    <td className="px-4 py-3">{task.points}</td>
                    <td className="px-4 py-3">
                      {task.completedAt
                        ? new Date(task.completedAt).toLocaleString()
                        : "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {getFilteredMyTasks().length === 0 && (
              <p className="p-4 text-sm text-gray-500">
                No completed task log available.
              </p>
            )}
          </div>
        </Card>

        {/* Pagination for my tasks */}
        {getFilteredMyTasks().length > 0 && (
          <div className="flex items-center justify-between mt-4">
            <span className="text-sm text-gray-600">
              Showing{" "}
              {getPaginatedMyTasks().length > 0
                ? (myTasksPage - 1) * myTasksLimit + 1
                : 0}{" "}
              -{" "}
              {Math.min(
                myTasksPage * myTasksLimit,
                getFilteredMyTasks().length,
              )}{" "}
              of {getFilteredMyTasks().length}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={myTasksPage === 1}
                onClick={() => setMyTasksPage(myTasksPage - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-gray-600 px-2 py-1">
                Page {myTasksPage} of {getMyTasksPageCount()}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={myTasksPage >= getMyTasksPageCount()}
                onClick={() => setMyTasksPage(myTasksPage + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


