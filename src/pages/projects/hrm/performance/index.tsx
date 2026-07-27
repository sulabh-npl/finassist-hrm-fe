import { useParams } from "@/pages/projects/hrm/router";
import { useState, useEffect } from "react";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { tasksApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";

interface EmployeePerformance {
  userId: string;
  userName: string;
  totalPoints: number;
  completedTasks: number;
}

interface UserPerformance {
  totalPoints: number;
  completedTasks: number;
}

export default function PerformancePage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const { access } = useAuth();
  const [userPerformance, setUserPerformance] = useState<UserPerformance>({
    totalPoints: 0,
    completedTasks: 0,
  });
  const [employeeStats, setEmployeeStats] = useState<EmployeePerformance[]>([]);
  const [filteredStats, setFilteredStats] = useState<EmployeePerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const { toast } = useToast();

  const toNumber = (value: unknown): number => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const currentOrgAccess = access?.find((org) => org.organizationId === orgId);
  const canViewTeamPerformance =
    isOwner ||
    currentOrgAccess?.accessLevel === "ADMIN" ||
    currentOrgAccess?.accessLevel === "OWNER";

  useEffect(() => {
    loadPerformanceData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [employeeStats, searchTerm, filterType]);

  const loadPerformanceData = async () => {
    try {
      setLoading(true);

      // Get user's performance data
      const pointsResponse = await tasksApi.userMonthlyPoints(orgId!);
      const tasksResponse = await tasksApi.userCompletedTasks(orgId!);

      const pointsPayload = pointsResponse.data?.data || pointsResponse.data;
      const tasksPagination = tasksResponse.data?.pagination;

      setUserPerformance({
        totalPoints: pointsPayload?.totalPoints || 0,
        completedTasks:
          tasksPagination?.total ||
          (Array.isArray(tasksResponse.data?.data)
            ? tasksResponse.data.data.length
            : 0),
      });

      // Get team leaderboard for owner/admin
      if (canViewTeamPerformance) {
        const adminResponse = await tasksApi.adminLeaderboard(orgId!);
        const rawLeaderboard =
          adminResponse.data?.data?.leaderboard ||
          adminResponse.data?.leaderboard ||
          [];

        const leaderboard: EmployeePerformance[] = rawLeaderboard.map(
          (item: any) => ({
            userId: String(item.userId || ""),
            userName: String(item.userName || item.name || "Unknown"),
            totalPoints: toNumber(item.totalPoints ?? item.points),
            completedTasks: toNumber(
              item.completedTasks ?? item.tasksCompleted ?? item.taskCount,
            ),
          }),
        );

        setEmployeeStats(leaderboard);
        setFilteredStats(leaderboard);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load performance data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...employeeStats];

    if (result.length === 0) {
      setFilteredStats([]);
      return;
    }

    // Search filter
    if (searchTerm.trim()) {
      result = result.filter((emp) =>
        emp.userName.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    // Filter by performance type
    if (filterType === "top") {
      // Top 10% performers
      const maxPoints = Math.max(...employeeStats.map((e) => e.totalPoints));
      const threshold = maxPoints * 0.9;
      result = result.filter((emp) => emp.totalPoints >= threshold);
    } else if (filterType === "high") {
      // High performers (more than median)
      const sorted = [...employeeStats].sort(
        (a, b) => b.totalPoints - a.totalPoints,
      );
      const median = sorted[Math.floor(sorted.length / 2)].totalPoints;
      result = result.filter((emp) => emp.totalPoints >= median);
    } else if (filterType === "productive") {
      // Most productive (most tasks completed)
      result = result.sort((a, b) => b.completedTasks - a.completedTasks);
    }

    // Sort by points descending
    result.sort((a, b) => b.totalPoints - a.totalPoints);
    setFilteredStats(result);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Performance</h1>
        <p className="text-gray-600 mt-1">
          Track your story points and achievements
        </p>
      </div>

      {/* My Points Section */}
      <div>
        <h2 className="text-2xl font-bold mb-4">My Points</h2>
        <div className="bg-white border rounded-lg p-6">
          <h3 className="text-lg font-semibold mb-4">Your Performance</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-gray-600 text-sm font-medium">
                Total Story Points
              </p>
              <div className="text-4xl font-bold text-blue-600 mt-2">
                {userPerformance.totalPoints}
              </div>
            </div>
            <div>
              <p className="text-gray-600 text-sm font-medium">
                Tasks Completed
              </p>
              <div className="text-4xl font-bold text-green-600 mt-2">
                {userPerformance.completedTasks}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* All Points Section */}
      {canViewTeamPerformance ? (
        <div>
          <h2 className="text-2xl font-bold mb-4">All Points</h2>

          {employeeStats.length > 0 ? (
            <>
              {/* Search and Filter */}
              <div className="space-y-4 mb-4">
                {/* Search */}
                <div className="relative">
                  <Search className="w-5 h-5 absolute left-3 top-3 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search employees..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  />
                </div>

                {/* Filters */}
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={() => setFilterType("all")}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                      filterType === "all"
                        ? "bg-blue-100 text-blue-700 border border-blue-300"
                        : "bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200"
                    }`}
                  >
                    All Employees
                  </button>
                  <button
                    onClick={() => setFilterType("top")}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                      filterType === "top"
                        ? "bg-blue-100 text-blue-700 border border-blue-300"
                        : "bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200"
                    }`}
                  >
                    Top Performers
                  </button>
                  <button
                    onClick={() => setFilterType("high")}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                      filterType === "high"
                        ? "bg-blue-100 text-blue-700 border border-blue-300"
                        : "bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200"
                    }`}
                  >
                    High Performers
                  </button>
                  <button
                    onClick={() => setFilterType("productive")}
                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                      filterType === "productive"
                        ? "bg-blue-100 text-blue-700 border border-blue-300"
                        : "bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200"
                    }`}
                  >
                    Most Productive
                  </button>
                </div>
              </div>

              {/* Performance Table */}
              {filteredStats.length > 0 ? (
                <div className="bg-white border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-6 py-3 text-left font-semibold">
                          Rank
                        </th>
                        <th className="px-6 py-3 text-left font-semibold">
                          Employee
                        </th>
                        <th className="px-6 py-3 text-left font-semibold">
                          Story Points
                        </th>
                        <th className="px-6 py-3 text-left font-semibold">
                          Tasks Completed
                        </th>
                        <th className="px-6 py-3 text-left font-semibold">
                          Avg Points/Task
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredStats.map((employee, index) => (
                        <tr
                          key={employee.userId}
                          className="border-b hover:bg-gray-50"
                        >
                          <td className="px-6 py-4 font-medium text-gray-700">
                            {index + 1}
                          </td>
                          <td className="px-6 py-4 font-medium">
                            {employee.userName}
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                              {employee.totalPoints}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            {employee.completedTasks}
                          </td>
                          <td className="px-6 py-4 text-gray-700">
                            {employee.completedTasks > 0
                              ? (
                                  employee.totalPoints / employee.completedTasks
                                ).toFixed(1)
                              : 0}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="bg-white border rounded-lg p-6 text-center">
                  <p className="text-gray-600">
                    {searchTerm
                      ? "No employees found matching your search"
                      : "No performance data available"}
                  </p>
                </div>
              )}

              {/* Stats Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="bg-white border rounded-lg p-4">
                  <p className="text-gray-600 text-sm font-medium">
                    Total Team Points
                  </p>
                  <div className="text-2xl font-bold text-blue-600 mt-2">
                    {employeeStats.reduce(
                      (sum, emp) => sum + toNumber(emp.totalPoints),
                      0,
                    )}
                  </div>
                </div>
                <div className="bg-white border rounded-lg p-4">
                  <p className="text-gray-600 text-sm font-medium">
                    Total Tasks Completed
                  </p>
                  <div className="text-2xl font-bold text-green-600 mt-2">
                    {employeeStats.reduce(
                      (sum, emp) => sum + toNumber(emp.completedTasks),
                      0,
                    )}
                  </div>
                </div>
                <div className="bg-white border rounded-lg p-4">
                  <p className="text-gray-600 text-sm font-medium">
                    Average Points/Employee
                  </p>
                  <div className="text-2xl font-bold text-purple-600 mt-2">
                    {employeeStats.length > 0
                      ? (
                          employeeStats.reduce(
                            (sum, emp) => sum + toNumber(emp.totalPoints),
                            0,
                          ) / employeeStats.length
                        ).toFixed(1)
                      : "0.0"}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white border rounded-lg p-6 text-center">
              <p className="text-gray-600">
                No team performance data available
              </p>
            </div>
          )}
        </div>
      ) : (
        <div>
          <h2 className="text-2xl font-bold mb-4">All Points</h2>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-blue-800">
              Contact your administrator to view team performance metrics.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}


