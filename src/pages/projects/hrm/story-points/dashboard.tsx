import { useParams } from "@/pages/projects/hrm/router";
import { useState, useEffect } from "react";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { tasksApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface EmployeeStats {
  userId: string;
  userName: string;
  totalPoints: number;
  taskPoints: number;
  awardPoints: number;
  tasksCompleted: number;
}

export default function StoryPointsDashboard() {
  const { orgId } = useParams<{ orgId: string }>();
  const { isAdmin: isOwner } = useHrmAccess();
  const [userPoints, setUserPoints] = useState(0);
  const [userTasks, setUserTasks] = useState(0);
  const [employeeStats, setEmployeeStats] = useState<EmployeeStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadDashboard();
    setCurrentMonth(
      new Date().toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
    );
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);

      // Get user's monthly story points
      const pointsResponse = await tasksApi.userMonthlyPoints(orgId!);
      setUserPoints(pointsResponse.data.totalPoints || 0);

      // Get user's completed tasks
      const tasksResponse = await tasksApi.userCompletedTasks(orgId!);
      setUserTasks(tasksResponse.data.count || 0);

      // Get admin stats if user is admin
      if (isOwner) {
        const adminResponse = await tasksApi.adminLeaderboard(orgId!);
        setEmployeeStats(adminResponse.data.employees || []);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">Story Points Dashboard</h1>
        <p className="text-gray-600 mt-1">{currentMonth}</p>
      </div>

      {/* User Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border rounded-lg p-6">
          <p className="text-gray-600 text-sm font-medium">Your Story Points</p>
          <div className="text-4xl font-bold text-blue-600 mt-2">
            {userPoints}
          </div>
          <p className="text-gray-500 text-sm mt-4">Points earned this month</p>
        </div>

        <div className="bg-white border rounded-lg p-6">
          <p className="text-gray-600 text-sm font-medium">Tasks Completed</p>
          <div className="text-4xl font-bold text-green-600 mt-2">
            {userTasks}
          </div>
          <p className="text-gray-500 text-sm mt-4">
            Tasks finished this month
          </p>
        </div>
      </div>

      {/* Admin View - Employee Stats */}
      {isOwner && employeeStats.length > 0 && (
        <div>
          <h2 className="text-2xl font-bold mb-4">Employee Story Points</h2>
          <div className="bg-white border rounded-lg overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left font-semibold">
                    Story Points
                  </th>
                  <th className="px-6 py-3 text-left font-semibold">
                    Tasks Completed
                  </th>
                </tr>
              </thead>
              <tbody>
                {employeeStats.map((employee) => (
                  <tr
                    key={employee.userId}
                    className="border-b hover:bg-gray-50"
                  >
                    <td className="px-6 py-4 font-medium">
                      {employee.userName}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-block bg-blue-100 text-blue-700 px-3 py-1 rounded font-semibold">
                        {employee.totalPoints}
                      </span>
                    </td>
                    <td className="px-6 py-4">{employee.tasksCompleted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!isOwner && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-blue-800">
            Contact your administrator to view team story points.
          </p>
        </div>
      )}
    </div>
  );
}


